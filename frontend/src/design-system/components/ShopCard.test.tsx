import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { contrastRatio, darken } from "@/shared/lib/color";
import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { type PublicShopCard, ShopCard } from "./ShopCard";

const shop: PublicShopCard = {
  id: 3,
  name: "Aïcha Mode",
  slug: "aicha-mode",
  description: "Melhfas, voiles et parfums de qualité.",
  logo_url: "http://localhost:8000/media/shops/logos/2026/11/a1b2.webp",
  primary_color: "#7C2D5B",
  accent_color: "#D4A52A",
  products_count: 280,
};

function link(): HTMLElement {
  return screen.getByRole("link");
}

function variable(name: string): string {
  return link().style.getPropertyValue(name);
}

describe("ShopCard", () => {
  it("un seul lien vers la boutique : nom, description, logo, nombre de produits", async () => {
    const { router } = await renderWithProviders(<ShopCard shop={shop} />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(link()).toHaveAttribute("href", "/boutiques/aicha-mode");
    expect(screen.getByRole("heading", { level: 3, name: "Aïcha Mode" })).toBeVisible();
    expect(link()).toHaveTextContent("Melhfas, voiles et parfums de qualité.");
    expect(link()).toHaveTextContent("280 produits");
    // Logo décoratif : le nom est déjà dans le lien.
    expect(link().querySelector("img")).toHaveAttribute("alt", "");
    await userEvent.setup().click(link());
    expect(router.state.location.pathname).toBe("/boutiques/aicha-mode");
  });

  it("atteint au clavier par Tab, ouvert par Entrée", async () => {
    const user = userEvent.setup();
    const { router } = await renderWithProviders(<ShopCard shop={shop} to="/ailleurs" />);
    await user.tab();
    expect(link()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(router.state.location.pathname).toBe("/ailleurs");
  });

  it.each([
    ["très claire", "#FFFDF5", "#1F2933"],
    ["très foncée", "#0A0A0A", "#FFFFFF"],
    ["prune", "#7C2D5B", "#FFFFFF"],
  ])("couleur %s : texte lisible sur tout le dégradé", async (_name, color, text) => {
    await renderWithProviders(<ShopCard shop={{ ...shop, primary_color: color }} />);
    expect(variable("--shop-from")).toBe(color);
    expect(variable("--shop-to")).toBe(darken(color, 0.12));
    expect(variable("--shop-ink")).toBe(text);
    expect(contrastRatio(text, variable("--shop-from"))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(text, variable("--shop-to"))).toBeGreaterThanOrEqual(4.5);
  });

  it("puce aux couleurs d'accent, assombrie comme un bouton (ensureContrast)", async () => {
    await renderWithProviders(<ShopCard shop={{ ...shop, accent_color: "#FACC15" }} />);
    const chip = variable("--shop-chip");
    expect(contrastRatio(variable("--shop-chip-ink"), chip)).toBeGreaterThanOrEqual(4.5);
  });

  it("sans logo : initiale ; couleur invalide : rôles du thème", async () => {
    await renderWithProviders(
      <ShopCard shop={{ ...shop, logo_url: null, primary_color: "rouge", products_count: 1 }} />,
    );
    expect(link().querySelector("img")).toBeNull();
    expect(link()).toHaveTextContent("A");
    expect(link()).toHaveTextContent("1 produit");
    expect(link()).not.toHaveAttribute("data-shop-colors");
    expect(link().className).toContain("bg-primary");
  });

  it("pluriels : aucun produit, et chiffres latins en arabe", async () => {
    const { unmount } = await renderWithProviders(
      <ShopCard shop={{ ...shop, products_count: 0 }} />,
    );
    expect(link()).toHaveTextContent("Aucun produit");
    unmount();
    await renderWithProviders(<ShopCard shop={{ ...shop, products_count: 1250 }} />, {
      lang: "ar",
    });
    expect(link()).toHaveTextContent(/1[.,\u202f\u00a0]?250 منتج/);
  });

  it("aucune violation axe grave, clair et sombre, FR et AR", async () => {
    for (const theme of ["light", "dark"] as const) {
      for (const lang of ["fr", "ar"] as const) {
        const { container, unmount } = await renderWithProviders(<ShopCard shop={shop} />, {
          theme,
          lang,
        });
        expect(await axe(container)).toHaveNoViolations();
        unmount();
      }
    }
  });
});
