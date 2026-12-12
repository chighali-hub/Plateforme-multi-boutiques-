import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Breadcrumb } from "./Breadcrumb";

const ITEMS = [
  { label: "Tableau de bord", to: "/espace-boutique" },
  { label: "Produits", to: "/espace-boutique/produits" },
  { label: "Voile bleu" },
];

describe("Breadcrumb", () => {
  it("nav nommée, liens, page courante annoncée, séparateurs non lus", async () => {
    const { container } = await renderWithProviders(<Breadcrumb items={ITEMS} />);
    const nav = screen.getByRole("navigation", { name: "Fil d'Ariane" });
    expect(screen.getByRole("link", { name: "Produits" })).toHaveAttribute(
      "href",
      "/espace-boutique/produits",
    );
    expect(screen.getByText("Voile bleu")).toHaveAttribute("aria-current", "page");
    const separators = nav.querySelectorAll("svg");
    expect(separators).toHaveLength(2);
    expect(separators[0]).toHaveAttribute("aria-hidden", "true");
    // Chevron orienté selon la langue (retourné en arabe).
    expect(separators[0]).toHaveClass("rtl:-scale-x-100");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("en arabe", async () => {
    await renderWithProviders(
      <Breadcrumb items={[{ label: "الرئيسية", to: "/" }, { label: "المنتجات" }]} />,
      {
        lang: "ar",
      },
    );
    expect(screen.getByRole("navigation", { name: "مسار التنقل" })).toBeInTheDocument();
  });
});
