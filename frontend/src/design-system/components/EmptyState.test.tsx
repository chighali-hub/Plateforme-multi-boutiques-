import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Button } from "./Button";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it.each([
    ["fr", "Aucune commande pour l'instant", "Ajouter un produit"],
    ["ar", "لا توجد طلبات حتى الآن", "إضافة منتج"],
  ] as const)("titre, texte et deux actions (%s)", async (lang, title, action) => {
    const { container } = await renderWithProviders(
      <EmptyState
        title={title}
        description="…"
        action={<Button>{action}</Button>}
        secondaryAction={<Button variant="ghost">2</Button>}
      />,
      { lang },
    );
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: action })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2" })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sans action : seulement le titre", async () => {
    await renderWithProviders(<EmptyState title="Vide" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
