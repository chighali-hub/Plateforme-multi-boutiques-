import { QueryClient } from "@tanstack/react-query";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import {
  makeCartQuote,
  makePublicProduct,
  makePublicProductDetail,
  makePublicProductPage,
  makePublicShopDetail,
} from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

import { cart, CART_MAX_LINES, CART_MAX_QUANTITY, useCartStore } from "./store";

const SHOP = "*/api/v1/public/shops/aicha-mode/";
const PRODUCTS = "*/api/v1/public/shops/aicha-mode/products/";
const QUOTE = "*/api/v1/public/shops/aicha-mode/cart/quote/";

/**
 * Premier rendu d'une route dans ce fichier : même avec le préchargement, le montage complet de la
 * coquille publique et de la grille sous la charge de la suite entière avec couverture (sans React
 * Compiler) peut dépasser la seconde par défaut de `findBy*`. On laisse de la marge, comme les
 * autres pages lourdes de la suite (voir DesignPage.test / AccountPages.test).
 */
const PAGE_RENDER_TIMEOUT = 10_000;

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

/** Sans réessais : un état d'erreur apparaît tout de suite. */
function noRetry() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

/** La grille de la boutique « aicha-mode » montre les produits donnés. */
function withShop(products = [makePublicProduct({ id: 101, name: "Melhfa" })]) {
  server.use(
    http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
    http.get(PRODUCTS, () => HttpResponse.json(makePublicProductPage(products))),
  );
}

describe("magasin du panier", () => {
  it("ajoute, incrémente, modifie, retire et vide, par boutique", () => {
    cart.add("a", 1);
    cart.add("a", 1, 2);
    expect(useCartStore.getState().byShop.a).toEqual([{ product_id: 1, quantity: 3 }]);

    cart.add("a", 2);
    cart.add("b", 9);
    expect(cart.linesOf("a")).toHaveLength(2);
    expect(cart.linesOf("b")).toEqual([{ product_id: 9, quantity: 1 }]);

    cart.setQuantity("a", 1, 5);
    expect(cart.linesOf("a").find((l) => l.product_id === 1)?.quantity).toBe(5);

    // Quantité 0 (ou moins) retire la ligne ; quantité au-dessus de 99 est plafonnée.
    cart.setQuantity("a", 1, 0);
    expect(cart.linesOf("a").find((l) => l.product_id === 1)).toBeUndefined();
    cart.setQuantity("a", 2, 999);
    expect(cart.linesOf("a").find((l) => l.product_id === 2)?.quantity).toBe(CART_MAX_QUANTITY);

    cart.remove("a", 2);
    expect(useCartStore.getState().byShop.a).toBeUndefined();

    cart.add("c", 1);
    cart.add("c", 2);
    cart.add("c", 3);
    cart.removeMany("c", [1, 3]);
    expect(cart.linesOf("c")).toEqual([{ product_id: 2, quantity: 1 }]);
    cart.clear("c");
    expect(useCartStore.getState().byShop.c).toBeUndefined();
  });

  it("ne dépasse pas 50 lignes par boutique", () => {
    for (let id = 1; id <= CART_MAX_LINES + 5; id += 1) cart.add("shop", id);
    expect(cart.linesOf("shop")).toHaveLength(CART_MAX_LINES);
  });
});

describe("panier sur la page boutique", () => {
  it("ajoute un produit depuis la grille, ouvre le tiroir et passe au paiement ; sans violation axe", async () => {
    withShop();
    const { container } = await renderRoute("/boutiques/aicha-mode", { session: null });

    // La carte montre « Ajouter » tant que le produit n'est pas dans le panier.
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole(
        "button",
        { name: "Ajouter Melhfa au panier" },
        { timeout: PAGE_RENDER_TIMEOUT },
      ),
    );
    expect(cart.linesOf("aicha-mode")).toEqual([{ product_id: 101, quantity: 1 }]);

    // Le bouton panier annonce désormais un article et ouvre le tiroir.
    await user.click(screen.getByRole("button", { name: /Voir le panier, 1/ }));
    const drawer = await screen.findByRole("dialog", { name: "Votre panier" });
    expect(await within(drawer).findByText("Produit 101")).toBeVisible();

    // Le pied propose l'acompte et le bouton or de paiement.
    const pay = within(drawer).getByRole("button", { name: "Effectuer le paiement" });
    expect(await axe(container)).toHaveNoViolations();

    await user.click(pay);
    await screen.findByRole("heading", { level: 1, name: "Finaliser le paiement" });
  });

  it("modifie la quantité et retire une ligne dans le tiroir", async () => {
    withShop();
    cart.add("aicha-mode", 101, 1);
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode", { session: null });

    await user.click(await screen.findByRole("button", { name: /Voir le panier/ }));
    const drawer = await screen.findByRole("dialog", { name: "Votre panier" });
    await within(drawer).findByText("Produit 101");

    await user.click(within(drawer).getByRole("button", { name: "Ajouter un exemplaire" }));
    await waitFor(() => expect(cart.linesOf("aicha-mode")[0]?.quantity).toBe(2));

    await user.click(within(drawer).getByRole("button", { name: "Retirer Produit 101 du panier" }));
    expect(await within(drawer).findByText("Votre panier est vide")).toBeVisible();
    expect(cart.linesOf("aicha-mode")).toHaveLength(0);
  });

  it("retire les produits devenus indisponibles signalés par le devis", async () => {
    withShop();
    server.use(
      http.post(QUOTE, () =>
        HttpResponse.json(makeCartQuote({ items: [], unavailable_product_ids: [101] })),
      ),
    );
    cart.add("aicha-mode", 101, 1);
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode", { session: null, queryClient: noRetry() });

    await user.click(await screen.findByRole("button", { name: /Voir le panier/ }));
    const drawer = await screen.findByRole("dialog", { name: "Votre panier" });
    expect(await within(drawer).findByText("Votre panier est vide")).toBeVisible();
    await waitFor(() => expect(cart.linesOf("aicha-mode")).toHaveLength(0));
  });
});

describe("ajout depuis la fiche produit", () => {
  it("choisit une quantité puis ajoute au panier", async () => {
    server.use(
      http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
      http.get("*/api/v1/public/shops/aicha-mode/products/101/", () =>
        HttpResponse.json(makePublicProductDetail({ id: 101, name: "Melhfa" })),
      ),
    );
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode/produits/101", { session: null });

    await screen.findByRole("heading", { level: 1, name: "Melhfa" });
    await user.click(screen.getByRole("button", { name: "Augmenter la quantité" }));
    await user.click(screen.getByRole("button", { name: "Augmenter la quantité" }));
    await user.click(screen.getByRole("button", { name: "Ajouter au panier" }));

    expect(cart.linesOf("aicha-mode")).toEqual([{ product_id: 101, quantity: 3 }]);
  });
});
