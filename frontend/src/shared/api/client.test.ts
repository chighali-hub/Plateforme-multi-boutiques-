import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { i18n } from "@/shared/i18n";
import { server } from "@/test/server";

import { api, API_BASE_URL, configureApiClient, resetApiClient } from "./client";
import { ApiError } from "./errors";

const ME_URL = "*/api/v1/auth/me/";

function apiErrorResponse(status: number, code: string, details: object = {}) {
  return HttpResponse.json({ error: { code, message: code, details } }, { status });
}

afterEach(() => resetApiClient());

describe("client HTTP", () => {
  it("a pour base /api/v1", () => {
    expect(API_BASE_URL).toBe("/api/v1");
  });

  it("envoie Accept-Language selon la langue de l'interface", async () => {
    const languages: (string | null)[] = [];
    server.use(
      http.get(ME_URL, ({ request }) => {
        languages.push(request.headers.get("Accept-Language"));
        return HttpResponse.json({});
      }),
    );
    await api.get("/auth/me/");
    await i18n.changeLanguage("ar");
    await api.get("/auth/me/");
    expect(languages).toEqual(["fr", "ar"]);
  });

  it("ajoute le jeton access s'il existe, sauf avec skipAuthHeader", async () => {
    const headers: (string | null)[] = [];
    server.use(
      http.get(ME_URL, ({ request }) => {
        headers.push(request.headers.get("Authorization"));
        return HttpResponse.json({});
      }),
    );
    await api.get("/auth/me/");
    configureApiClient({ getAccessToken: () => "jeton-a" });
    await api.get("/auth/me/");
    await api.get("/auth/me/", { skipAuthHeader: true });
    expect(headers).toEqual([null, "Bearer jeton-a", null]);
  });

  it("rejette toujours une ApiError", async () => {
    server.use(http.get(ME_URL, () => apiErrorResponse(404, "NOT_FOUND")));
    const error: unknown = await api.get("/auth/me/").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, code: "NOT_FOUND" });
  });

  it("rafraîchit sur 401 TOKEN_INVALID puis rejoue la requête une seule fois", async () => {
    let token = "ancien";
    const seen: (string | null)[] = [];
    server.use(
      http.get(ME_URL, ({ request }) => {
        const header = request.headers.get("Authorization");
        seen.push(header);
        return header === "Bearer nouveau"
          ? HttpResponse.json({ id: 1 })
          : apiErrorResponse(401, "TOKEN_INVALID");
      }),
    );
    const refreshAccessToken = vi.fn(() => {
      token = "nouveau";
      return Promise.resolve();
    });
    configureApiClient({
      getAccessToken: () => token,
      canRefresh: () => true,
      refreshAccessToken,
    });

    const response = await api.get("/auth/me/");
    expect(response.data).toEqual({ id: 1 });
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(seen).toEqual(["Bearer ancien", "Bearer nouveau"]);
  });

  it("ne rejoue pas une deuxième fois si le 401 persiste", async () => {
    let calls = 0;
    server.use(
      http.get(ME_URL, () => {
        calls += 1;
        return apiErrorResponse(401, "TOKEN_INVALID");
      }),
    );
    const refreshAccessToken = vi.fn(() => Promise.resolve());
    configureApiClient({ canRefresh: () => true, refreshAccessToken });

    await expect(api.get("/auth/me/")).rejects.toMatchObject({ code: "TOKEN_INVALID" });
    expect(calls).toBe(2);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
  });

  it("propage l'échec du rafraîchissement sans rejouer", async () => {
    let calls = 0;
    server.use(
      http.get(ME_URL, () => {
        calls += 1;
        return apiErrorResponse(401, "TOKEN_INVALID");
      }),
    );
    const failure = new ApiError({ status: 401, code: "TOKEN_INVALID" });
    configureApiClient({
      canRefresh: () => true,
      refreshAccessToken: () => Promise.reject(failure),
    });

    await expect(api.get("/auth/me/")).rejects.toBe(failure);
    expect(calls).toBe(1);
  });

  it("ne rafraîchit pas sans jeton refresh, avec skipAuthRefresh ou sur un autre 401", async () => {
    const refreshAccessToken = vi.fn(() => Promise.resolve());
    server.use(http.get(ME_URL, () => apiErrorResponse(401, "TOKEN_INVALID")));
    configureApiClient({ canRefresh: () => false, refreshAccessToken });
    await expect(api.get("/auth/me/")).rejects.toBeInstanceOf(ApiError);

    configureApiClient({ canRefresh: () => true });
    await expect(api.get("/auth/me/", { skipAuthRefresh: true })).rejects.toBeInstanceOf(ApiError);

    server.use(http.get(ME_URL, () => apiErrorResponse(401, "INVALID_CREDENTIALS")));
    await expect(api.get("/auth/me/")).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    expect(refreshAccessToken).not.toHaveBeenCalled();
  });

  it.each(["SHOP_EXPIRED", "SHOP_BLOCKED"])("signale un 403 %s à la session", async (code) => {
    const onShopLocked = vi.fn();
    const onStateForbidden = vi.fn();
    configureApiClient({ onShopLocked, onStateForbidden });
    server.use(
      http.get(ME_URL, () =>
        apiErrorResponse(403, code, {
          admin_whatsapp: "+22200000000",
          whatsapp_url: "https://wa.me/22200000000",
        }),
      ),
    );
    await expect(api.get("/auth/me/")).rejects.toMatchObject({ code });
    expect(onShopLocked).toHaveBeenCalledWith(
      expect.objectContaining({
        code,
        details: expect.objectContaining({ admin_whatsapp: "+22200000000" }),
      }),
    );
    expect(onStateForbidden).not.toHaveBeenCalled();
  });

  it("signale un 403 SHOP_STATE_FORBIDDEN à la session", async () => {
    const onShopLocked = vi.fn();
    const onStateForbidden = vi.fn();
    configureApiClient({ onShopLocked, onStateForbidden });
    server.use(http.get(ME_URL, () => apiErrorResponse(403, "SHOP_STATE_FORBIDDEN")));
    await expect(api.get("/auth/me/")).rejects.toMatchObject({ code: "SHOP_STATE_FORBIDDEN" });
    expect(onStateForbidden).toHaveBeenCalledTimes(1);
    expect(onShopLocked).not.toHaveBeenCalled();
  });

  it("convertit une coupure réseau en NETWORK_ERROR", async () => {
    server.use(http.get(ME_URL, () => HttpResponse.error()));
    await expect(api.get("/auth/me/")).rejects.toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });
});
