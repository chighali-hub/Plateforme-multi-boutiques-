import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { bootstrapSession, readShopLock, type User } from "@/shared/auth";
import { REFRESH_STORAGE_KEY } from "@/shared/auth/tokens";
import { i18n } from "@/shared/i18n";
import {
  apiErrorBody,
  makeAdminUser,
  makePublicProductDetail,
  makePublicShopDetail,
  makeShopUser,
} from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

type Space = "public" | "shop" | "admin";

const activeShop = () => makeShopUser({ state: "ACTIVE", slug: "aicha-mode" });

/** Toutes les routes de 03 §1 : chemin, coquille attendue, titre français, utilisateur. */
const ROUTES: [string, Space, string, "visitor" | "shop" | "admin"][] = [
  ["/", "public", "Accueil", "visitor"],
  ["/recherche?q=melehfa", "public", "Résultats de recherche", "visitor"],
  ["/boutiques/aicha-mode", "public", "Boutique", "visitor"],
  ["/boutiques/aicha-mode/produits/7", "public", "Fiche produit", "visitor"],
  ["/boutiques/aicha-mode/paiement", "public", "Paiement", "visitor"],
  ["/commande/CMD-2026-000042", "public", "Confirmation de commande", "visitor"],
  ["/mes-commandes", "public", "Suivi de mes commandes", "visitor"],
  ["/creer-ma-boutique", "shop", "Créer votre boutique", "visitor"],
  ["/creer-ma-boutique/verification", "shop", "Vérification de l'e-mail", "visitor"],
  ["/connexion", "shop", "Connexion", "visitor"],
  ["/mot-de-passe-oublie", "shop", "Mot de passe oublié", "visitor"],
  ["/compte-expire", "public", "Compte expiré", "visitor"],
  ["/compte-bloque", "public", "Compte bloqué", "visitor"],
  ["/page-inexistante", "public", "Page introuvable", "visitor"],
  ["/espace-boutique/bienvenue", "shop", "Bienvenue", "shop"],
  ["/espace-boutique/design", "shop", "Choix du design", "shop"],
  ["/espace-boutique/conditions", "shop", "Conditions", "shop"],
  ["/espace-boutique", "shop", "Tableau de bord", "shop"],
  ["/espace-boutique/commandes", "shop", "Commandes", "shop"],
  ["/espace-boutique/commandes/12", "shop", "Détail de la commande", "shop"],
  ["/espace-boutique/produits", "shop", "Produits", "shop"],
  ["/espace-boutique/produits/nouveau", "shop", "Nouveau produit", "shop"],
  ["/espace-boutique/produits/5", "shop", "Modifier le produit", "shop"],
  ["/espace-boutique/categories", "shop", "Catégories", "shop"],
  ["/espace-boutique/import", "shop", "Import en masse", "shop"],
  ["/espace-boutique/import/3", "shop", "Suivi de l'import", "shop"],
  ["/espace-boutique/recharge", "shop", "Charger mon compte", "shop"],
  ["/espace-boutique/profil", "shop", "Profil et banques", "shop"],
  ["/espace-boutique/parametres", "shop", "Paramètres", "shop"],
  ["/espace-boutique/notifications", "shop", "Notifications", "shop"],
  ["/espace-admin/connexion", "admin", "Connexion de l'administrateur", "visitor"],
  ["/espace-admin", "admin", "Tableau de bord", "admin"],
  ["/espace-admin/boutiques", "admin", "Boutiques", "admin"],
  ["/espace-admin/boutiques/9", "admin", "Fiche de la boutique", "admin"],
  ["/espace-admin/recharges", "admin", "Historique des recharges", "admin"],
  ["/espace-admin/audit", "admin", "Journal d'audit", "admin"],
  ["/espace-admin/parametres", "admin", "Paramètres", "admin"],
  ["/espace-admin/notifications", "admin", "Notifications", "admin"],
];

/** Pages réelles dont le titre visible diffère du titre de l'onglet (10 §3.2). */
const HEADINGS: Record<string, string> = {
  "/": "Toutes les boutiques de Mauritanie, au même endroit",
  "/recherche?q=melehfa": "Résultats pour « melehfa »",
  "/compte-expire": "Votre compte a expiré",
  // Pages de la phase 8 : titre de la carte ; sans code en attente, la page du code l'indique.
  "/connexion": "Connexion à votre boutique",
  "/creer-ma-boutique": "Créer votre boutique",
  "/mot-de-passe-oublie": "Mot de passe oublié",
  "/creer-ma-boutique/verification": "Aucune vérification en cours",
  "/compte-bloque": "Votre compte est bloqué",
  // Pages de la phase 7 au premier affichage, sans panier ni commande suivie : états
  // (panier vide au paiement, aucune commande au suivi) et confirmation (ouverte sans état).
  "/boutiques/aicha-mode/paiement": "Votre panier est vide",
  "/commande/CMD-2026-000042": "Merci pour votre commande !",
  "/mes-commandes": "Aucune commande suivie",
};

function userFor(kind: "visitor" | "shop" | "admin"): User | null {
  if (kind === "shop") return activeShop();
  if (kind === "admin") return makeAdminUser();
  return null;
}

async function pageHeading(name?: string) {
  return screen.findByRole("heading", { level: 1, ...(name ? { name } : {}) });
}

function spaceOf(element: HTMLElement): string | null {
  return element.closest("[data-space]")?.getAttribute("data-space") ?? null;
}

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

describe("toutes les routes de 03 §1", () => {
  // Les pages boutique (06) et fiche produit affichent le nom (dynamique) de la boutique ou du
  // produit en <h1>. Pour vérifier ici la coquille et le titre d'onglet, on fixe des données
  // déterministes dont le nom vaut le titre attendu, comme la carte HEADINGS le fait ailleurs.
  beforeEach(() => {
    server.use(
      http.get("*/api/v1/public/shops/:slug/", () =>
        HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode", name: "Boutique" })),
      ),
      http.get("*/api/v1/public/shops/:slug/products/:id/", () =>
        HttpResponse.json(makePublicProductDetail({ name: "Fiche produit" })),
      ),
    );
  });

  it.each(ROUTES)("%s → coquille %s, page « %s »", async (path, space, title, kind) => {
    const { router } = await renderRoute(path, { session: userFor(kind) });
    const heading = await pageHeading(HEADINGS[path] ?? title);
    expect(spaceOf(heading)).toBe(space);
    expect(router.state.location.pathname).toBe(path.split("?")[0]);
    await waitFor(() => expect(document.title).toBe(`${title} · Plateforme multi-boutiques`));
  });
});

describe("gardes", () => {
  it("visiteur dans l'espace boutique → connexion avec next", async () => {
    const { router } = await renderRoute("/espace-boutique/commandes?page=2", { session: null });
    await pageHeading("Connexion à votre boutique");
    expect(router.state.location.pathname).toBe("/connexion");
    expect(router.state.location.search).toBe(
      `?next=${encodeURIComponent("/espace-boutique/commandes?page=2")}`,
    );
  });

  it("visiteur dans l'espace admin → connexion admin avec next", async () => {
    const { router } = await renderRoute("/espace-admin/audit", { session: null });
    await pageHeading("Connexion de l'administrateur");
    expect(router.state.location.pathname).toBe("/espace-admin/connexion");
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent("/espace-admin/audit")}`);
  });

  it("boutique dans l'espace admin → espace boutique ; admin dans l'espace boutique → admin", async () => {
    const shop = await renderRoute("/espace-admin/boutiques", { session: activeShop() });
    await waitFor(() => expect(shop.router.state.location.pathname).toBe("/espace-boutique"));
    shop.unmount();

    const admin = await renderRoute("/espace-boutique/produits", { session: makeAdminUser() });
    await waitFor(() => expect(admin.router.state.location.pathname).toBe("/espace-admin"));
  });

  it("connecté sur la page de connexion → next interne", async () => {
    const { router } = await renderRoute(
      `/connexion?next=${encodeURIComponent("/espace-boutique/commandes")}`,
      { session: activeShop() },
    );
    await pageHeading("Commandes");
    expect(router.state.location.pathname).toBe("/espace-boutique/commandes");
  });

  it.each(["https://site.externe", "//site.externe", "/\\site.externe"])(
    "connecté sur la page de connexion → next externe %s refusé",
    async (next) => {
      const { router } = await renderRoute(`/connexion?next=${encodeURIComponent(next)}`, {
        session: activeShop(),
      });
      await pageHeading("Tableau de bord");
      expect(router.state.location.pathname).toBe("/espace-boutique");
    },
  );

  it("admin connecté sur sa page de connexion → tableau de bord admin", async () => {
    const { router } = await renderRoute("/espace-admin/connexion", { session: makeAdminUser() });
    await pageHeading("Tableau de bord");
    expect(router.state.location.pathname).toBe("/espace-admin");
  });

  it("affiche le chargement de la session puis la page", async () => {
    window.localStorage.setItem(REFRESH_STORAGE_KEY, "refresh-stocke");
    const user = activeShop();
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    server.use(
      http.post("*/api/v1/auth/token/refresh/", async () => {
        await answered;
        return HttpResponse.json({ access: "a", refresh: "r" });
      }),
      http.get("*/api/v1/auth/me/", () => HttpResponse.json(user)),
    );
    void bootstrapSession();
    await renderRoute("/espace-boutique/commandes");

    expect(await screen.findByRole("status")).toHaveTextContent("Chargement de votre session…");
    answer();
    await pageHeading("Commandes");
  });

  it("onboarding : redirection selon l'étape (03 §4.1)", async () => {
    const user = makeShopUser({ state: "ONBOARDING", onboarding_step: "ACCEPT_TERMS" });
    const { router } = await renderRoute("/espace-boutique/commandes", { session: user });
    await pageHeading("Conditions");
    expect(router.state.location.pathname).toBe("/espace-boutique/conditions");
  });

  it("boutique expirée : la requête suivante mène à /compte-expire avec les details", async () => {
    const details = { expired_at: "2026-12-20T10:00:00+00:00", admin_whatsapp: "22334455" };
    server.use(
      http.get("*/api/v1/auth/me/", () =>
        HttpResponse.json(apiErrorBody("SHOP_EXPIRED", details), { status: 403 }),
      ),
    );
    const { router } = await renderRoute("/espace-boutique", {
      session: makeShopUser({ state: "EXPIRED" }),
    });
    await pageHeading("Votre compte a expiré");
    expect(router.state.location.pathname).toBe("/compte-expire");
    expect(readShopLock()).toEqual({ code: "SHOP_EXPIRED", details });
    expect(window.localStorage.getItem(REFRESH_STORAGE_KEY)).toBeNull();
  });
});

describe("session dans les coquilles", () => {
  it("déconnexion confirmée → connexion de l'espace, session vidée", async () => {
    const user = userEvent.setup();
    const { router } = await renderRoute("/espace-boutique/produits", { session: activeShop() });
    await pageHeading("Produits");

    await user.click(screen.getByRole("button", { name: "Se déconnecter" }));
    const dialog = screen.getByRole("alertdialog", { name: "Se déconnecter ?" });
    // Confirmation neutre (09 §19 E) : « Annuler » reçoit le focus initial.
    expect(within(dialog).getByRole("button", { name: "Annuler" })).toHaveFocus();
    await user.click(within(dialog).getByRole("button", { name: "Se déconnecter" }));

    await pageHeading("Connexion à votre boutique");
    expect(router.state.location.pathname).toBe("/connexion");
    expect(router.state.location.search).toBe("");
    expect(window.localStorage.getItem(REFRESH_STORAGE_KEY)).toBeNull();
  });

  it("déconnexion annulée (bouton ou Échap) : rien ne change", async () => {
    const user = userEvent.setup();
    await renderRoute("/espace-admin", { session: makeAdminUser() });
    await pageHeading("Tableau de bord");
    const opener = screen.getByRole("button", { name: "Se déconnecter" });

    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();

    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("session expirée pendant la navigation → connexion avec next", async () => {
    server.use(
      http.get("*/api/v1/shop/orders/", () =>
        HttpResponse.json(apiErrorBody("TOKEN_INVALID"), { status: 401 }),
      ),
    );
    const { router } = await renderRoute("/espace-boutique/commandes", { session: activeShop() });
    await pageHeading("Commandes");
    const { api } = await import("@/shared/api/client");
    await expect(api.get("/shop/orders/")).rejects.toMatchObject({ code: "TOKEN_INVALID" });

    await pageHeading("Connexion à votre boutique");
    expect(router.state.location.search).toBe(
      `?next=${encodeURIComponent("/espace-boutique/commandes")}`,
    );
    expect(router.state.location.state).toEqual({ sessionExpired: true });
  });

  it("déconnexion dans un autre onglet → connexion", async () => {
    const { router } = await renderRoute("/espace-admin/audit", { session: makeAdminUser() });
    await pageHeading("Journal d'audit");
    window.localStorage.removeItem(REFRESH_STORAGE_KEY);
    window.dispatchEvent(new StorageEvent("storage", { key: REFRESH_STORAGE_KEY }));
    await pageHeading("Connexion de l'administrateur");
    expect(router.state.location.pathname).toBe("/espace-admin/connexion");
  });

  it("lien « Voir ma boutique » vers la page publique", async () => {
    await renderRoute("/espace-boutique", { session: activeShop() });
    await pageHeading("Tableau de bord");
    expect(screen.getByRole("link", { name: "Voir ma boutique" })).toHaveAttribute(
      "href",
      "/boutiques/aicha-mode",
    );
  });
});

describe("langue et sens de lecture", () => {
  it("le bouton عربي passe l'interface en arabe, de droite à gauche", async () => {
    const user = userEvent.setup();
    await renderRoute("/", { session: null });
    await pageHeading("Toutes les boutiques de Mauritanie, au même endroit");
    expect(document.documentElement).toHaveAttribute("dir", "ltr");

    await user.click(screen.getByRole("button", { name: "العربية" }));

    await pageHeading("كل متاجر موريتانيا في مكان واحد");
    expect(document.documentElement).toHaveAttribute("lang", "ar");
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(window.localStorage.getItem("pmb:lang")).toBe("ar");
    await waitFor(() => expect(document.title).toBe("الرئيسية · منصة المتاجر المتعددة"));

    await user.click(screen.getByRole("button", { name: "Français" }));
    await pageHeading("Toutes les boutiques de Mauritanie, au même endroit");
    expect(document.documentElement).toHaveAttribute("dir", "ltr");
  });

  it("une page d'une fonctionnalité charge ses traductions arabes à la demande", async () => {
    await i18n.changeLanguage("ar");
    await renderRoute("/espace-admin/audit", { session: makeAdminUser() });
    await pageHeading("سجل التدقيق");
  });
});
