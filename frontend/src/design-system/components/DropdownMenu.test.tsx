import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pencil, Trash2 } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Button } from "./Button";
import { DropdownMenu } from "./DropdownMenu";
import { SpaceRoot } from "./SpaceRoot";

function Example({ onEdit = vi.fn(), onRemove = vi.fn() }) {
  return (
    <SpaceRoot space="public">
      <DropdownMenu
        trigger={<Button aria-label="Plus d'actions">…</Button>}
        items={[
          { type: "label", label: "Produit" },
          { label: "Modifier", icon: Pencil, onSelect: onEdit },
          { label: "Dupliquer", onSelect: vi.fn(), disabled: true },
          { type: "separator" },
          { label: "Retirer", icon: Trash2, tone: "danger", onSelect: onRemove },
        ]}
      />
    </SpaceRoot>
  );
}

describe("DropdownMenu", () => {
  it("Entrée ouvre sur la première action, flèches (action désactivée sautée), Entrée choisit", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    const { container } = await renderWithProviders(<Example onRemove={onRemove} />);
    const trigger = screen.getByRole("button", { name: "Plus d'actions" });
    trigger.focus();
    await user.keyboard("{Enter}");
    const menu = screen.getByRole("menu");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(menu.closest("[data-space]")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Modifier" })).toHaveFocus();
    expect(screen.getByRole("menuitem", { name: "Dupliquer" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("menuitem", { name: "Retirer" })).toHaveClass("text-danger");
    expect(await axe(container)).toHaveNoViolations();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Retirer" })).toHaveFocus();
    // En boucle : retour à la première action.
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Modifier" })).toHaveFocus();
    await user.keyboard("{ArrowUp}{Enter}");
    expect(onRemove).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("Espace ouvre, première lettre, Échap ferme et rend le focus", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    await renderWithProviders(<Example onEdit={onEdit} />);
    const trigger = screen.getByRole("button", { name: "Plus d'actions" });
    trigger.focus();
    await user.keyboard(" ");
    await user.keyboard("r");
    expect(screen.getByRole("menuitem", { name: "Retirer" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Modifier" }));
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it("en arabe : menu de droite à gauche", async () => {
    const user = userEvent.setup();
    const { container } = await renderWithProviders(<Example />, { lang: "ar" });
    await user.click(screen.getByRole("button", { name: "Plus d'actions" }));
    expect(screen.getByRole("menu")).toHaveAttribute("dir", "rtl");
    expect(await axe(container)).toHaveNoViolations();
  });
});
