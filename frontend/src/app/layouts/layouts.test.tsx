import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import { type User } from "@/shared/auth";
import { i18n } from "@/shared/i18n";
import { axe } from "@/test/axe";
import { makeAdminUser, makeShopUser } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";

/** Une page par coquille : PublicLayout, AuthLayout, ShopLayout, AdminLayout. */
const SHELLS: [string, string, "public" | "shop" | "admin", () => User | null][] = [
  ["PublicLayout", "/", "public", () => null],
  ["AuthLayout", "/connexion", "shop", () => null],
  ["ShopLayout", "/espace-boutique/commandes", "shop", () => makeShopUser({ state: "ACTIVE" })],
  ["AdminLayout", "/espace-admin/boutiques", "admin", () => makeAdminUser()],
];

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

describe("accessibilité des coquilles (axe-core)", () => {
  for (const language of ["fr", "ar"] as const) {
    it.each(SHELLS)(`%s en ${language}`, async (_name, path, space, user) => {
      await i18n.changeLanguage(language);
      const { container } = await renderRoute(path, { session: user() });
      const heading = await screen.findByRole("heading", { level: 1 });
      expect(heading.closest("[data-space]")).toHaveAttribute("data-space", space);
      expect(document.documentElement).toHaveAttribute("dir", language === "ar" ? "rtl" : "ltr");
      expect(screen.getByRole("main")).toContainElement(heading);
      expect(await axe(container)).toHaveNoViolations();
    });
  }
});

describe("éléments des coquilles", () => {
  it("lien d'évitement vers le contenu principal", async () => {
    await renderRoute("/", { session: null });
    await screen.findByRole("heading", { level: 1 });
    const skip = screen.getByRole("link", { name: "Aller au contenu" });
    expect(skip).toHaveAttribute("href", `#${screen.getByRole("main").id}`);
  });

  it("tiroir mobile : ouverture, lien actif, fermeture par Échap et par navigation", async () => {
    const user = userEvent.setup();
    const { router } = await renderRoute("/espace-boutique/commandes", {
      session: makeShopUser({ state: "ACTIVE" }),
    });
    await screen.findByRole("heading", { level: 1, name: "Commandes" });

    const toggle = screen.getByRole("button", { name: "Ouvrir le menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Fermer le menu");
    // Tiroir du design system : fenêtre nommée, reliée au bouton, focus enfermé dedans.
    const panel = screen.getByRole("dialog", { name: "Navigation principale" });
    expect(toggle).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toBeVisible();
    expect(panel).toContainElement(document.activeElement as HTMLElement);
    const drawer = within(panel);
    expect(drawer.getByRole("link", { name: "Commandes" })).toHaveAttribute("aria-current", "page");

    await user.keyboard("{Escape}");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();

    await user.click(toggle);
    await user.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Produits" }));
    await screen.findByRole("heading", { level: 1, name: "Produits" });
    expect(router.state.location.pathname).toBe("/espace-boutique/produits");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("menu latéral de l'admin : liens de l'espace", async () => {
    await renderRoute("/espace-admin", { session: makeAdminUser() });
    await screen.findByRole("heading", { level: 1, name: "Tableau de bord" });
    const navs = screen.getAllByRole("navigation", { name: "Navigation principale" });
    const sidebar = within(navs.at(-1) as HTMLElement);
    expect(sidebar.getByRole("link", { name: "Tableau de bord" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(sidebar.getByRole("link", { name: "Journal d'audit" })).toHaveAttribute(
      "href",
      "/espace-admin/audit",
    );
  });

  it("choix du thème : appliqué et mémorisé", async () => {
    const user = userEvent.setup();
    await renderRoute("/", { session: null });
    await screen.findByRole("heading", { level: 1 });
    const theme = within(screen.getByRole("group", { name: "Thème" }));
    expect(theme.getByRole("radio", { name: "Système" })).toBeChecked();

    await user.click(theme.getByRole("radio", { name: "Sombre" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem("pmb:theme")).toBe("dark");

    await user.click(theme.getByRole("radio", { name: "Système" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(window.localStorage.getItem("pmb:theme")).toBeNull();
  });
});
