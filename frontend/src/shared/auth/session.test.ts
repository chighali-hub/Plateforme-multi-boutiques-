import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { api } from "@/shared/api/client";
import { queryClient } from "@/shared/api/queryClient";
import {
  apiErrorBody,
  makeAdminUser,
  makeShopUser,
  makeTokenPair,
  makeTokens,
} from "@/test/factories";
import { server } from "@/test/server";

import {
  bootstrapSession,
  endSession,
  getSessionState,
  installSession,
  loginAdmin,
  loginShop,
  logout,
  onSessionEvent,
  type SessionEvent,
  startSession,
} from "./session";
import { readShopLock, SHOP_LOCK_STORAGE_KEY } from "./shopLock";
import { getAccessToken, readRefreshToken, REFRESH_STORAGE_KEY } from "./tokens";

const REFRESH_URL = "*/api/v1/auth/token/refresh/";
const ME_URL = "*/api/v1/auth/me/";
const LOGOUT_URL = "*/api/v1/auth/logout/";
const ORDERS_URL = "*/api/v1/shop/orders/";

const EXPIRED_DETAILS = {
  expired_at: "2026-12-20T10:00:00+00:00",
  admin_whatsapp: "22334455",
  whatsapp_url: "https://wa.me/22222334455",
};

let uninstall: () => void = () => undefined;
let events: SessionEvent[] = [];
let stopEvents: () => void = () => undefined;

beforeEach(() => {
  uninstall = installSession();
  events = [];
  stopEvents = onSessionEvent((event) => events.push(event));
});

afterEach(() => {
  stopEvents();
  uninstall();
});

function storeRefresh(token: string) {
  window.localStorage.setItem(REFRESH_STORAGE_KEY, token);
}

/** Refresh qui fait tourner les jetons et compte ses appels. */
function rotatingRefresh() {
  const calls: string[] = [];
  server.use(
    http.post(REFRESH_URL, async ({ request }) => {
      const { refresh } = (await request.json()) as { refresh: string };
      calls.push(refresh);
      return HttpResponse.json(makeTokenPair({ access: `access-${calls.length}` }));
    }),
  );
  return calls;
}

describe("démarrage de la session", () => {
  it("reste anonyme sans jeton refresh, sans appel réseau", async () => {
    await bootstrapSession();
    expect(getSessionState()).toMatchObject({ status: "anonymous", user: null });
  });

  it("rafraîchit puis charge /auth/me/", async () => {
    const user = makeShopUser();
    storeRefresh("refresh-initial");
    const refreshCalls = rotatingRefresh();
    const authorizations: (string | null)[] = [];
    server.use(
      http.get(ME_URL, ({ request }) => {
        authorizations.push(request.headers.get("Authorization"));
        return HttpResponse.json(user);
      }),
    );

    await bootstrapSession();

    expect(refreshCalls).toEqual(["refresh-initial"]);
    expect(authorizations).toEqual(["Bearer access-1"]);
    expect(getSessionState()).toEqual({ status: "authenticated", user });
    expect(readRefreshToken()).not.toBe("refresh-initial");
  });

  it("vide la session si le rafraîchissement échoue (401)", async () => {
    storeRefresh("refresh-revoque");
    await bootstrapSession();
    expect(getSessionState().status).toBe("anonymous");
    expect(readRefreshToken()).toBeNull();
    expect(events).toEqual([{ type: "logged-out", reason: "expired", role: null }]);
  });

  it.each([
    ["SHOP_EXPIRED", "/compte-expire"],
    ["SHOP_BLOCKED", "/compte-bloque"],
  ])("refresh en 403 %s : session vidée et details gardés", async (code) => {
    storeRefresh("refresh-boutique");
    server.use(
      http.post(REFRESH_URL, () =>
        HttpResponse.json(apiErrorBody(code, EXPIRED_DETAILS), { status: 403 }),
      ),
    );

    await bootstrapSession();

    expect(getSessionState().status).toBe("anonymous");
    expect(readRefreshToken()).toBeNull();
    expect(getAccessToken()).toBeNull();
    expect(readShopLock()).toEqual({ code, details: EXPIRED_DETAILS });
    expect(events).toEqual([{ type: "shop-locked", lock: { code, details: EXPIRED_DETAILS } }]);
  });

  it("garde le jeton si le réseau est coupé", async () => {
    storeRefresh("refresh-garde");
    server.use(http.post(REFRESH_URL, () => HttpResponse.error()));
    await bootstrapSession();
    expect(getSessionState().status).toBe("anonymous");
    expect(readRefreshToken()).toBe("refresh-garde");
    expect(events).toEqual([]);
  });
});

describe("rafraîchissement du jeton", () => {
  it("un seul rafraîchissement pour plusieurs 401 simultanés, chaque requête rejouée une fois", async () => {
    startSession(makeTokens(makeShopUser(), { access: "access-expire", refresh: "refresh-0" }));
    const refreshCalls = rotatingRefresh();
    const ordersCalls: (string | null)[] = [];
    server.use(
      http.get(ORDERS_URL, ({ request }) => {
        const authorization = request.headers.get("Authorization");
        ordersCalls.push(authorization);
        return authorization === "Bearer access-expire"
          ? HttpResponse.json(apiErrorBody("TOKEN_INVALID"), { status: 401 })
          : HttpResponse.json({ count: 0, results: [] });
      }),
    );

    const responses = await Promise.all([
      api.get("/shop/orders/"),
      api.get("/shop/orders/"),
      api.get("/shop/orders/"),
    ]);

    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    expect(refreshCalls).toEqual(["refresh-0"]);
    expect(ordersCalls.filter((header) => header === "Bearer access-expire")).toHaveLength(3);
    expect(ordersCalls.filter((header) => header === "Bearer access-1")).toHaveLength(3);
  });

  it("échec du rafraîchissement : déconnexion avec le motif « expired »", async () => {
    startSession(makeTokens(makeShopUser(), { access: "access-expire" }));
    queryClient.setQueryData(["shop", "me"], { name: "garde" });
    server.use(
      http.get(ORDERS_URL, () => HttpResponse.json(apiErrorBody("TOKEN_INVALID"), { status: 401 })),
    );

    await expect(api.get("/shop/orders/")).rejects.toMatchObject({ code: "TOKEN_INVALID" });

    expect(getSessionState()).toMatchObject({ status: "anonymous", user: null });
    expect(readRefreshToken()).toBeNull();
    expect(queryClient.getQueryData(["shop", "me"])).toBeUndefined();
    expect(events).toEqual([{ type: "logged-out", reason: "expired", role: "SHOP" }]);
  });

  it("réessaie avec le jeton tourné par un autre onglet", async () => {
    startSession(
      makeTokens(makeShopUser(), { access: "access-expire", refresh: "refresh-ancien" }),
    );
    const calls: string[] = [];
    server.use(
      http.post(REFRESH_URL, async ({ request }) => {
        const { refresh } = (await request.json()) as { refresh: string };
        calls.push(refresh);
        if (refresh === "refresh-ancien") {
          // L'autre onglet a fait tourner le jeton pendant cette requête.
          storeRefresh("refresh-autre-onglet");
          return HttpResponse.json(apiErrorBody("TOKEN_INVALID"), { status: 401 });
        }
        return HttpResponse.json(makeTokenPair({ access: "access-neuf" }));
      }),
      http.get(ORDERS_URL, ({ request }) =>
        request.headers.get("Authorization") === "Bearer access-neuf"
          ? HttpResponse.json({ count: 0, results: [] })
          : HttpResponse.json(apiErrorBody("TOKEN_INVALID"), { status: 401 }),
      ),
    );

    await expect(api.get("/shop/orders/")).resolves.toMatchObject({ status: 200 });
    expect(calls).toEqual(["refresh-ancien", "refresh-autre-onglet"]);
    expect(getSessionState().status).toBe("authenticated");
  });
});

describe("erreurs globales", () => {
  it("SHOP_EXPIRED sur une requête : session vidée, details gardés, événement", async () => {
    startSession(makeTokens());
    server.use(
      http.get(ORDERS_URL, () =>
        HttpResponse.json(apiErrorBody("SHOP_EXPIRED", { ...EXPIRED_DETAILS, autre: 1 }), {
          status: 403,
        }),
      ),
    );

    await expect(api.get("/shop/orders/")).rejects.toMatchObject({ code: "SHOP_EXPIRED" });

    expect(getSessionState().status).toBe("anonymous");
    expect(readRefreshToken()).toBeNull();
    expect(JSON.parse(window.sessionStorage.getItem(SHOP_LOCK_STORAGE_KEY) ?? "")).toEqual({
      code: "SHOP_EXPIRED",
      details: EXPIRED_DETAILS,
    });
    expect(events).toEqual([
      { type: "shop-locked", lock: { code: "SHOP_EXPIRED", details: EXPIRED_DETAILS } },
    ]);
  });

  it("SHOP_STATE_FORBIDDEN : recharge l'utilisateur", async () => {
    startSession(makeTokens(makeShopUser({ state: "PENDING" })));
    const updated = makeShopUser({ state: "ACTIVE" });
    server.use(
      http.get(ORDERS_URL, () =>
        HttpResponse.json(apiErrorBody("SHOP_STATE_FORBIDDEN"), { status: 403 }),
      ),
      http.get(ME_URL, () => HttpResponse.json(updated)),
    );

    await expect(api.get("/shop/orders/")).rejects.toMatchObject({
      code: "SHOP_STATE_FORBIDDEN",
    });
    await expect.poll(() => getSessionState().user).toEqual(updated);
  });
});

describe("connexion", () => {
  it("connexion boutique : jetons stockés, utilisateur connecté", async () => {
    const tokens = makeTokens(makeShopUser());
    const bodies: unknown[] = [];
    server.use(
      http.post("*/api/v1/auth/shop/login/", async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(tokens);
      }),
    );

    const user = await loginShop({ email: "aicha@example.com", password: "secret" });

    expect(user).toEqual(tokens.user);
    expect(bodies).toEqual([{ email: "aicha@example.com", password: "secret" }]);
    expect(getAccessToken()).toBe(tokens.access);
    expect(readRefreshToken()).toBe(tokens.refresh);
    expect(getSessionState()).toEqual({ status: "authenticated", user: tokens.user });
  });

  it("connexion admin", async () => {
    const tokens = makeTokens(makeAdminUser());
    server.use(http.post("*/api/v1/auth/admin/login/", () => HttpResponse.json(tokens)));
    await expect(loginAdmin({ email: "admin@plateforme.mr", password: "x" })).resolves.toEqual(
      tokens.user,
    );
  });

  it("identifiants incorrects : erreur sans rafraîchissement ni session", async () => {
    await expect(loginShop({ email: "a@b.mr", password: "faux" })).rejects.toMatchObject({
      status: 401,
      code: "INVALID_CREDENTIALS",
    });
    expect(getSessionState().user).toBeNull();
    expect(events).toEqual([]);
  });

  it("boutique expirée à la connexion : details gardés et événement", async () => {
    server.use(
      http.post("*/api/v1/auth/shop/login/", () =>
        HttpResponse.json(apiErrorBody("SHOP_EXPIRED", EXPIRED_DETAILS), { status: 403 }),
      ),
    );
    await expect(loginShop({ email: "a@b.mr", password: "x" })).rejects.toMatchObject({
      code: "SHOP_EXPIRED",
    });
    expect(readShopLock()).toEqual({ code: "SHOP_EXPIRED", details: EXPIRED_DETAILS });
    expect(events.map((event) => event.type)).toEqual(["shop-locked"]);
  });
});

describe("déconnexion", () => {
  it("appelle /auth/logout/ avec le refresh puis vide la session", async () => {
    const tokens = makeTokens();
    startSession(tokens);
    queryClient.setQueryData(["shop", "me"], { name: "x" });
    const calls: { body: unknown; authorization: string | null }[] = [];
    server.use(
      http.post(LOGOUT_URL, async ({ request }) => {
        calls.push({
          body: await request.json(),
          authorization: request.headers.get("Authorization"),
        });
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await logout();

    expect(calls).toEqual([
      { body: { refresh: tokens.refresh }, authorization: `Bearer ${tokens.access}` },
    ]);
    expect(getSessionState()).toMatchObject({ status: "anonymous", user: null });
    expect(readRefreshToken()).toBeNull();
    expect(queryClient.getQueryData(["shop", "me"])).toBeUndefined();
    expect(events).toEqual([{ type: "logged-out", reason: "logout", role: "SHOP" }]);
  });

  it("access expiré : rafraîchit puis se déconnecte avec le NOUVEAU refresh", async () => {
    startSession(makeTokens(makeShopUser(), { access: "access-expire", refresh: "refresh-0" }));
    const refreshCalls: string[] = [];
    const logoutBodies: unknown[] = [];
    server.use(
      http.post(LOGOUT_URL, async ({ request }) => {
        if (request.headers.get("Authorization") === "Bearer access-expire") {
          return HttpResponse.json(apiErrorBody("TOKEN_INVALID"), { status: 401 });
        }
        logoutBodies.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    let rotated = "";
    server.use(
      http.post(REFRESH_URL, async ({ request }) => {
        refreshCalls.push(((await request.json()) as { refresh: string }).refresh);
        const pair = makeTokenPair({ access: "access-1" });
        rotated = pair.refresh;
        return HttpResponse.json(pair);
      }),
    );

    await logout();

    expect(refreshCalls).toEqual(["refresh-0"]);
    expect(logoutBodies).toEqual([{ refresh: rotated }]);
    expect(readRefreshToken()).toBeNull();
    expect(events).toEqual([{ type: "logged-out", reason: "logout", role: "SHOP" }]);
  });

  it("vide la session même si l'API échoue", async () => {
    startSession(makeTokens());
    server.use(http.post(LOGOUT_URL, () => HttpResponse.error()));
    await logout();
    expect(getSessionState().status).toBe("anonymous");
    expect(readRefreshToken()).toBeNull();
    expect(events.map((event) => event.type)).toEqual(["logged-out"]);
  });

  it("vide la session même si le rafraîchissement échoue", async () => {
    startSession(makeTokens());
    server.use(
      http.post(LOGOUT_URL, () =>
        HttpResponse.json(apiErrorBody("TOKEN_INVALID"), { status: 401 }),
      ),
    );
    await logout();
    expect(readRefreshToken()).toBeNull();
    expect(events).toEqual([{ type: "logged-out", reason: "logout", role: "SHOP" }]);
  });

  it("n'émet rien si aucune session n'était ouverte", async () => {
    endSession("logout");
    await logout();
    expect(events).toEqual([]);
  });
});

describe("synchronisation entre onglets", () => {
  function storageEvent(key: string | null) {
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }

  it("déconnexion dans un autre onglet : session vidée ici", () => {
    startSession(makeTokens(makeAdminUser()));
    window.localStorage.removeItem(REFRESH_STORAGE_KEY);
    storageEvent(REFRESH_STORAGE_KEY);
    expect(getSessionState().status).toBe("anonymous");
    expect(getAccessToken()).toBeNull();
    expect(events).toEqual([{ type: "logged-out", reason: "other-tab", role: "ADMIN" }]);
  });

  it("connexion dans un autre onglet : session rétablie ici", async () => {
    await bootstrapSession();
    const user = makeShopUser();
    rotatingRefresh();
    server.use(http.get(ME_URL, () => HttpResponse.json(user)));
    storeRefresh("refresh-autre-onglet");
    storageEvent(REFRESH_STORAGE_KEY);
    await expect.poll(() => getSessionState()).toEqual({ status: "authenticated", user });
  });

  it("ignore les autres clés et la rotation d'un jeton déjà connu", () => {
    startSession(makeTokens());
    storageEvent("pmb:theme");
    storeRefresh("refresh-tourne");
    storageEvent(REFRESH_STORAGE_KEY);
    expect(getSessionState().status).toBe("authenticated");
    expect(events).toEqual([]);
  });
});

describe("événements", () => {
  it("garde les événements émis sans abonné et les livre à l'abonnement", () => {
    stopEvents();
    startSession(makeTokens());
    endSession("expired");
    const received: SessionEvent[] = [];
    const stop = onSessionEvent((event) => received.push(event));
    expect(received).toEqual([{ type: "logged-out", reason: "expired", role: "SHOP" }]);
    stop();
  });
});
