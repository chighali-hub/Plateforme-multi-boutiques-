import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import {
  apiErrorBody,
  makePublicProduct,
  makePublicProductDetail,
  makePublicProductPage,
  makePublicShopDetail,
} from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

const SHOP = "*/api/v1/public/shops/aicha-mode/";
const PRODUCTS = "*/api/v1/public/shops/aicha-mode/products/";
const PRODUCT = "*/api/v1/public/shops/aicha-mode/products/120/";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

describe("Fiche produit — page /boutiques/:slug/produits/:id", () => {
  it("ouverture directe : page complète (fil d'Ariane, image, prix, description, contacts), axe", async () => {
    server.use(
      http.get(SHOP, () =>
        HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode", name: "Aïcha Mode" })),
      ),
      http.get(PRODUCT, () =>
        HttpResponse.json(
          makePublicProductDetail({
            id: 120,
            name: "Melhfa bleue royale",
            price: 2500,
            description: "Belle melhfa de qualité.",
            category: { id: 4, name: "Melhfas" },
          }),
        ),
      ),
    );
    const { container } = await renderRoute("/boutiques/aicha-mode/produits/120", {
      session: null,
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Melhfa bleue royale" }),
    ).toBeVisible();
    expect(document.title).toBe("Melhfa bleue royale · Plateforme multi-boutiques");
    expect(screen.getByText("2 500 MRU")).toBeVisible();
    expect(screen.getByText("Belle melhfa de qualité.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Aïcha Mode" })).toHaveAttribute(
      "href",
      "/boutiques/aicha-mode",
    );
    expect(screen.getByRole("link", { name: "Melhfas" })).toHaveAttribute(
      "href",
      "/boutiques/aicha-mode?category=4",
    );
    expect(screen.getByRole("link", { name: /Appeler le/ })).toHaveAttribute(
      "href",
      "tel:+22236123456",
    );
    const whatsapp = screen.getByRole("link", { name: /Poser une question sur ce produit/ });
    expect(whatsapp.getAttribute("href")).toContain("wa.me/22236123456?text=");
    expect(whatsapp.getAttribute("href")).toContain("Melhfa");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("produit indisponible (404) : message et retour à la boutique", async () => {
    server.use(
      http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
      http.get(PRODUCT, () => HttpResponse.json(apiErrorBody("NOT_FOUND"), { status: 404 })),
    );
    await renderRoute("/boutiques/aicha-mode/produits/120", { session: null });

    // Fiche en page : l'état est le titre principal (h1).
    expect(
      await screen.findByRole("heading", { level: 1, name: "Ce produit n'est plus disponible" }),
    ).toBeVisible();
    expect(document.title).toBe("Fiche produit · Plateforme multi-boutiques");
    expect(screen.getByRole("link", { name: "Retour à la boutique" })).toHaveAttribute(
      "href",
      "/boutiques/aicha-mode",
    );
  });
});

describe("Fiche produit — fenêtre depuis la grille", () => {
  it("clic sur une carte : fenêtre partageable, boutique derrière, fermeture par Échap", async () => {
    server.use(
      http.get(SHOP, () =>
        HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode", name: "Aïcha Mode" })),
      ),
      http.get(PRODUCTS, () =>
        HttpResponse.json(
          makePublicProductPage([makePublicProduct({ id: 120, name: "Melhfa bleue royale" })]),
        ),
      ),
      http.get(PRODUCT, () =>
        HttpResponse.json(
          makePublicProductDetail({ id: 120, name: "Melhfa bleue royale", price: 2500 }),
        ),
      ),
    );
    const user = userEvent.setup();
    const { router } = await renderRoute("/boutiques/aicha-mode", { session: null });

    await waitFor(() => expect(document.title).toBe("Aïcha Mode · Plateforme multi-boutiques"));
    await user.click(await screen.findByRole("link", { name: "Melhfa bleue royale" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Melhfa bleue royale" })).toBeVisible();
    expect(within(dialog).getByText("2 500 MRU")).toBeVisible();
    // Route partageable, boutique toujours montée derrière (la fenêtre modale masque l'arrière-plan
    // aux technologies d'assistance via `aria-hidden`, d'où `hidden: true`).
    expect(router.state.location.pathname).toBe("/boutiques/aicha-mode/produits/120");
    // Onglet : le produit ouvert l'emporte sur la boutique restée derrière.
    await waitFor(() =>
      expect(document.title).toBe("Melhfa bleue royale · Plateforme multi-boutiques"),
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Aïcha Mode", hidden: true }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(router.state.location.pathname).toBe("/boutiques/aicha-mode");
    // Fenêtre fermée : le nom de la boutique revient.
    await waitFor(() => expect(document.title).toBe("Aïcha Mode · Plateforme multi-boutiques"));
  });
});
