import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { type ProductCardData, ProductCard } from "./ProductCard";

const product: ProductCardData = {
  id: 120,
  name: "Melhfa bleue royale",
  price: 2500,
  thumbnail_url: "http://localhost:8000/media/products/2026/11/9f3c_thumb.webp",
};

/** Carte reliée à un panier d'essai. */
function CartDemo({ max }: { max?: number }) {
  const [quantity, setQuantity] = useState(0);
  return (
    <ProductCard
      product={product}
      to="/boutiques/aicha-mode/produits/120"
      quantity={quantity}
      maxQuantity={max}
      onAdd={() => setQuantity(1)}
      onQuantityChange={setQuantity}
    />
  );
}

describe("ProductCard", () => {
  it("image carrée différée, nom et prix ; image et nom forment un seul lien", async () => {
    await renderWithProviders(
      <ProductCard product={product} to="/boutiques/aicha-mode/produits/120" />,
    );
    const link = screen.getByRole("link", { name: "Melhfa bleue royale" });
    expect(link).toHaveAttribute("href", "/boutiques/aicha-mode/produits/120");
    const image = link.querySelector("img");
    expect(image).toHaveAttribute("loading", "lazy");
    expect(image).toHaveAttribute("alt", "");
    expect(screen.getByRole("heading", { level: 3, name: "Melhfa bleue royale" })).toBeVisible();
    expect(screen.getByText("2 500 MRU")).toBeVisible();
  });

  it("« Ajouter » devient un sélecteur de quantité, au clavier", async () => {
    const user = userEvent.setup();
    await renderWithProviders(<CartDemo max={2} />);
    await user.tab();
    await user.tab();
    const add = screen.getByRole("button", { name: "Ajouter Melhfa bleue royale au panier" });
    expect(add).toHaveFocus();
    await user.keyboard("{Enter}");
    const group = screen.getByRole("group", { name: "Quantité de Melhfa bleue royale" });
    expect(within(group).getByRole("status")).toHaveTextContent("1");
    const plus = within(group).getByRole("button", { name: "Ajouter un Melhfa bleue royale" });
    await user.click(plus);
    expect(within(group).getByRole("status")).toHaveTextContent("2");
    // Quantité maximale atteinte.
    expect(plus).toBeDisabled();
    const minus = within(group).getByRole("button", { name: "Retirer un Melhfa bleue royale" });
    minus.focus();
    await user.keyboard(" ");
    await user.keyboard(" ");
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ajouter Melhfa/ })).toBeVisible();
  });

  it("showAdd=false : carte de parcours, prix seul, aucun bouton panier", async () => {
    await renderWithProviders(
      <ProductCard product={product} to="/boutiques/aicha-mode/produits/120" showAdd={false} />,
    );
    expect(screen.getByRole("link", { name: "Melhfa bleue royale" })).toBeVisible();
    expect(screen.getByText("2 500 MRU")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("sans image : emplacement neutre annoncé « Pas de photo »", async () => {
    const onAdd = vi.fn();
    await renderWithProviders(
      <ProductCard product={{ ...product, thumbnail_url: null }} to="/p" onAdd={onAdd} />,
    );
    expect(screen.getByRole("link")).toHaveTextContent("Pas de photo");
    expect(screen.getByRole("link").querySelector("img")).toBeNull();
    await userEvent.setup().click(screen.getByRole("button"));
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("en arabe : libellés traduits et prix en chiffres latins", async () => {
    await renderWithProviders(<ProductCard product={product} to="/p" quantity={3} />, {
      lang: "ar",
    });
    expect(screen.getByRole("group", { name: "كمية Melhfa bleue royale" })).toBeVisible();
    expect(screen.getByText(/2\s500 MRU/)).toBeVisible();
  });

  it("aucune violation axe grave, clair et sombre, avec et sans panier", async () => {
    for (const theme of ["light", "dark"] as const) {
      for (const quantity of [0, 2]) {
        const { container, unmount } = await renderWithProviders(
          <ProductCard product={product} to="/p" quantity={quantity} />,
          { theme },
        );
        expect(await axe(container)).toHaveNoViolations();
        unmount();
      }
    }
  });
});
