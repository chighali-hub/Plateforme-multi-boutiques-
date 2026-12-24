import { onlineManager } from "@tanstack/react-query";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { type User } from "@/shared/auth";
import { axe } from "@/test/axe";
import { makeAdminUser, makeShopUser } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

/** Les pages ciblées échouent à l'affichage tant que `crash.on` est vrai. */
const crash = vi.hoisted(() => ({ on: false }));

vi.mock("@/shared/routing/PlaceholderPage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/routing/PlaceholderPage")>();
  return {
    PlaceholderPage: () => {
      if (crash.on) throw new Error("Panne de test : pile technique");
      return <actual.PlaceholderPage />;
    },
  };
});

// Le site public n'a plus de page provisoire : « Mes commandes » (désormais implémentée) sert de
// page qui échoue pour l'espace public, pilotée par le même drapeau `crash.on`.
vi.mock("@/features/order-tracking/pages/MyOrdersPage", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/order-tracking/pages/MyOrdersPage")>();
  return {
    MyOrdersPage: () => {
      if (crash.on) throw new Error("Panne de test : pile technique");
      return <actual.MyOrdersPage />;
    },
  };
});

// Même principe pour l'espace de connexion des boutiques : la page de connexion (phase 8).
vi.mock("@/features/shop-auth/pages/LoginPage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/shop-auth/pages/LoginPage")>();
  return {
    LoginPage: () => {
      if (crash.on) throw new Error("Panne de test : pile technique");
      return <actual.LoginPage />;
    },
  };
});

type Space = "public" | "shop" | "admin";

const SPACES: [string, string, Space, () => User | null, string][] = [
  ["site public", "/mes-commandes", "public", () => null, "Créer votre boutique"],
  ["connexion boutique", "/connexion", "shop", () => null, "Plateforme multi-boutiques"],
  ["connexion admin", "/espace-admin/connexion", "admin", () => null, "Administration"],
  [
    "espace boutique",
    "/espace-boutique/commandes",
    "shop",
    () => makeShopUser({ state: "ACTIVE" }),
    "Se déconnecter",
  ],
  ["espace admin", "/espace-admin/audit", "admin", () => makeAdminUser(), "Se déconnecter"],
];

const spaceOf = (element: HTMLElement) =>
  element.closest("[data-space]")?.getAttribute("data-space");

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

describe("ErrorBoundary par espace", () => {
  it.each(SPACES)(
    "%s : erreur d'une page → état d'erreur dans la coquille, sans pile technique",
    async (_name, path, space, user, shellText) => {
      crash.on = true;
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      try {
        const { container } = await renderRoute(path, { session: user() });
        const heading = await screen.findByRole("heading", {
          level: 1,
          name: "Une erreur est survenue",
        });
        expect(spaceOf(heading)).toBe(space);
        expect(screen.getByRole("main")).toContainElement(heading);
        // La coquille reste : en-tête, navigation, déconnexion.
        expect(screen.getAllByText(shellText).length).toBeGreaterThan(0);
        expect(screen.getByRole("button", { name: "Réessayer" })).toBeInTheDocument();
        // Illustration error-generic, chargée à la demande, décorative.
        await waitFor(() =>
          expect(heading.closest("section")?.querySelector("[aria-hidden] svg")).not.toBeNull(),
        );
        expect(container).not.toHaveTextContent("Panne de test");
        expect(await axe(container)).toHaveNoViolations();
      } finally {
        crash.on = false;
      }
    },
  );

  it("« Réessayer » recharge la page", async () => {
    crash.on = true;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const reload = vi.fn();
    vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, reload });
    try {
      await renderRoute("/mes-commandes", { session: null });
      await userEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
      expect(reload).toHaveBeenCalledOnce();
    } finally {
      crash.on = false;
    }
  });

  it("en arabe", async () => {
    crash.on = true;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      await renderRoute("/mes-commandes", { session: null, lang: "ar" });
      expect(await screen.findByRole("heading", { level: 1, name: "حدث خطأ" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "إعادة المحاولة" })).toBeInTheDocument();
    } finally {
      crash.on = false;
    }
  });
});

describe("page introuvable dans chaque espace", () => {
  it.each([
    ["/lien/casse", "public", (): User | null => null, "/"],
    [
      "/espace-boutique/inexistant",
      "shop",
      () => makeShopUser({ state: "ACTIVE" }),
      "/espace-boutique",
    ],
    ["/espace-admin/inexistant", "admin", () => makeAdminUser(), "/espace-admin"],
  ] as const)("%s → 404 dans la coquille %s, retour à %s", async (path, space, user, home) => {
    const { container } = await renderRoute(path, { session: user() });
    const heading = await screen.findByRole("heading", { level: 1, name: "Page introuvable" });
    expect(spaceOf(heading)).toBe(space);
    expect(
      screen.getByText("Le lien est peut-être incorrect ou la page a été déplacée."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour à l'accueil" })).toHaveAttribute("href", home);
    // Illustration error-404 (panneau), chargée à la demande, réduite dans le Registre.
    await waitFor(() =>
      expect(heading.closest("section")?.querySelector("[aria-hidden] svg")).not.toBeNull(),
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("en arabe", async () => {
    await renderRoute("/lien/casse", { session: null, lang: "ar" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "الصفحة غير موجودة" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "العودة إلى الصفحة الرئيسية" })).toBeInTheDocument();
  });
});

describe("hors connexion", () => {
  const HEALTH = "*/api/v1/health/";
  afterEach(() => onlineManager.setOnline(true));

  /** `apiUp` : l'API répond malgré tout (site hébergé sur la machine, sans Internet). */
  function goOffline(offline: boolean, { apiUp = false } = {}) {
    if (offline && !apiUp) server.use(http.get(HEALTH, () => HttpResponse.error()));
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(!offline);
    act(() => {
      window.dispatchEvent(new Event(offline ? "offline" : "online"));
    });
  }

  it.each([
    [
      "site public",
      "/",
      (): User | null => null,
      "Toutes les boutiques de Mauritanie, au même endroit",
      "public",
    ],
    ["espace admin", "/espace-admin/audit", () => makeAdminUser(), "Journal d'audit", "admin"],
  ] as const)(
    "%s : l'état apparaît avec offline et disparaît avec online, la page reste montée",
    async (_name, path, user, title, space) => {
      await renderRoute(path, { session: user() });
      const page = await screen.findByRole("heading", { level: 1, name: title });

      goOffline(true);
      const alert = screen.getByRole("alert");
      expect(within(alert).getByRole("heading", { level: 1 })).toHaveTextContent(
        "Vous êtes hors connexion",
      );
      expect(alert).toHaveTextContent(
        "Vérifiez votre connexion internet ; nous réessaierons automatiquement.",
      );
      expect(spaceOf(alert)).toBe(space);
      // Illustration error-offline téléchargée à l'ouverture : elle s'affiche sans réseau.
      await waitFor(() => expect(alert.querySelector("[aria-hidden] svg")).not.toBeNull());
      // Masquée mais toujours montée : une saisie en cours est conservée.
      expect(page).toBeInTheDocument();
      expect(page).not.toBeVisible();
      // Sans réponse de l'API, « Réessayer » garde l'état affiché.
      const retry = within(alert).getByRole("button", { name: "Réessayer" });
      await userEvent.click(retry);
      await waitFor(() => expect(retry).not.toHaveAttribute("aria-busy", "true"));
      expect(page).not.toBeVisible();

      goOffline(false);
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(page).toBeVisible();
    },
  );

  it("navigateur déconnecté mais API joignable : la page revient toute seule", async () => {
    await renderRoute("/", { session: null });
    const page = await screen.findByRole("heading", { level: 1 });
    goOffline(true, { apiUp: true });
    await waitFor(() => expect(page).toBeVisible());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onlineManager.isOnline()).toBe(true);
  });

  it("« Réessayer » réaffiche la page dès que l'API répond", async () => {
    await renderRoute("/", { session: null });
    const page = await screen.findByRole("heading", { level: 1 });
    goOffline(true);
    const retry = await screen.findByRole("button", { name: "Réessayer" });
    expect(onlineManager.isOnline()).toBe(false);

    server.use(http.get(HEALTH, () => HttpResponse.json({ status: "ok" })));
    await userEvent.click(retry);
    await waitFor(() => expect(page).toBeVisible());
    expect(onlineManager.isOnline()).toBe(true);

    // Nouvelle coupure : la réponse précédente ne compte plus.
    goOffline(true);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(page).not.toBeVisible();
  });

  it("en arabe", async () => {
    await renderRoute("/", { session: null, lang: "ar" });
    await screen.findByRole("heading", { level: 1, name: "كل متاجر موريتانيا في مكان واحد" });
    goOffline(true);
    expect(screen.getByRole("alert")).toHaveTextContent("أنت غير متصل بالإنترنت");
  });
});
