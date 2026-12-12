import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Tabs } from "./Tabs";

const TABS = [
  { value: "all", label: "Toutes", content: "Toutes les commandes" },
  { value: "new", label: "Nouvelles", count: 3, content: "3 commandes à confirmer" },
  { value: "refused", label: "Refusées", disabled: true, content: "" },
  { value: "done", label: "Livrées", content: "Commandes livrées" },
];

describe("Tabs", () => {
  it("liste nommée, panneau relié, flèches droite/gauche en français, Début et Fin", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = await renderWithProviders(
      <Tabs label="Statut des commandes" tabs={TABS} onValueChange={onValueChange} />,
    );
    expect(screen.getByRole("tablist", { name: "Statut des commandes" })).toBeInTheDocument();
    const all = screen.getByRole("tab", { name: "Toutes" });
    expect(all).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Toutes" })).toHaveTextContent(
      "Toutes les commandes",
    );
    expect(screen.getByRole("tab", { name: "Nouvelles 3" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    await user.tab();
    expect(all).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Nouvelles 3" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(onValueChange).toHaveBeenLastCalledWith("new");
    // Onglet désactivé sauté.
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Livrées" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(all).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Livrées" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Nouvelles 3" })).toHaveFocus();
    // Tab va au panneau.
    await user.tab();
    expect(screen.getByRole("tabpanel")).toHaveFocus();
  });

  it("en arabe : la flèche gauche va à l'onglet suivant", async () => {
    const user = userEvent.setup();
    const { container } = await renderWithProviders(
      <Tabs label="حالة الطلبات" tabs={TABS} defaultValue="new" />,
      { lang: "ar" },
    );
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-orientation", "horizontal");
    screen.getByRole("tab", { name: "Nouvelles 3" }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Livrées" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Nouvelles 3" })).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });
});
