import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { CardGridSkeleton } from "./CardGridSkeleton";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { DetailSkeleton } from "./DetailSkeleton";
import { LoadingState } from "./LoadingState";
import { TableSkeleton } from "./TableSkeleton";

const shapes = (container: HTMLElement) => container.querySelectorAll("span.animate-appear");

describe("LoadingState", () => {
  it.each([
    ["fr", "Chargement…"],
    ["ar", "جارٍ التحميل…"],
  ] as const)(
    "zone aria-busy avec « Chargement… » pour les lecteurs d'écran (%s)",
    async (lang, label) => {
      const { container } = await renderWithProviders(
        <LoadingState>
          <TableSkeleton />
        </LoadingState>,
        { lang },
      );
      expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent(label);
      expect(screen.getByRole("status")).toHaveClass("sr-only");
      expect(await axe(container)).toHaveNoViolations();
    },
  );

  it("libellé personnalisé", async () => {
    await renderWithProviders(
      <LoadingState label="Chargement des commandes…">
        <span />
      </LoadingState>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Chargement des commandes…");
  });
});

describe("squelettes types", () => {
  it("grille de boutiques 3:4 et de produits, du nombre demandé", async () => {
    const { container, unmount } = await renderWithProviders(<CardGridSkeleton count={3} />);
    expect(container.querySelectorAll(".aspect-3\\/4")).toHaveLength(3);
    unmount();
    const products = await renderWithProviders(<CardGridSkeleton variant="product" count={2} />);
    expect(products.container.querySelectorAll(".aspect-square")).toHaveLength(2);
    expect(shapes(products.container)).toHaveLength(6);
  });

  it("tableau : en-tête et lignes × colonnes, lignes de 40 px dans le Registre", async () => {
    const { container } = await renderWithProviders(<TableSkeleton rows={3} columns={2} />);
    expect(shapes(container)).toHaveLength(2 + 3 * 2);
    expect(container.querySelector(".h-14")).toHaveClass("in-data-[space=admin]:h-10");
  });

  it("fiche avec ou sans image", async () => {
    const { container, unmount } = await renderWithProviders(<DetailSkeleton lines={2} />);
    expect(container.querySelector(".aspect-square")).toBeInTheDocument();
    expect(shapes(container)).toHaveLength(1 + 3 + 2 * 2);
    unmount();
    const plain = await renderWithProviders(<DetailSkeleton withImage={false} />);
    expect(plain.container.querySelector(".aspect-square")).toBeNull();
  });

  it("tableau de bord : chiffres clés, zone principale, carte latérale", async () => {
    const { container } = await renderWithProviders(<DashboardSkeleton stats={2} />);
    expect(shapes(container)).toHaveLength(2 * 3 + 2 + 4);
  });

  it("tous décoratifs (aria-hidden), sans violation axe", async () => {
    const { container } = await renderWithProviders(
      <LoadingState>
        <CardGridSkeleton />
        <TableSkeleton />
        <DetailSkeleton />
        <DashboardSkeleton />
      </LoadingState>,
    );
    for (const root of container.querySelectorAll("[aria-busy] > div")) {
      expect(root).toHaveAttribute("aria-hidden", "true");
    }
    expect(await axe(container)).toHaveNoViolations();
  });
});
