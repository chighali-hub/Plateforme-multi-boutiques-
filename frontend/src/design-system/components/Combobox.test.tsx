import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Combobox } from "./Combobox";
import { Dialog } from "./Dialog";

const CATEGORIES = [
  { value: "robes", label: "Robes" },
  { value: "voiles", label: "Voiles et melhfas" },
  { value: "epices", label: "Épices" },
  { value: "electro", label: "Électroménager" },
];

async function renderCombobox(props: Partial<Parameters<typeof Combobox>[0]> = {}, lang?: "ar") {
  const onValueChange = vi.fn();
  const rendered = await renderWithProviders(
    <Combobox
      label="Catégorie"
      name="category"
      options={CATEGORIES}
      onValueChange={onValueChange}
      {...props}
    />,
    { lang },
  );
  const input = screen.getByRole("combobox");
  const hidden = rendered.container.querySelector<HTMLInputElement>('input[type="hidden"]');
  return { ...rendered, input, hidden, onValueChange };
}

describe("Combobox", () => {
  it("motif ARIA : champ combobox relié à sa liste, fermée au départ", async () => {
    const ref = createRef<HTMLInputElement>();
    const { input, container } = await renderCombobox({ ref, hint: "Tapez pour filtrer" });
    expect(ref.current).toBe(input);
    expect(input).toHaveAccessibleName("Catégorie");
    expect(input).toHaveAccessibleDescription("Tapez pour filtrer");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).toHaveAttribute("aria-autocomplete", "list");
    expect(input).toHaveAttribute(
      "aria-controls",
      screen.getByRole("listbox", { hidden: true }).id,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("filtre sans accents ni casse, flèches et Entrée choisissent", async () => {
    const { input, hidden, onValueChange, container } = await renderCombobox();
    await userEvent.type(input, "e");
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Robes",
      "Voiles et melhfas",
      "Épices",
      "Électroménager",
    ]);
    await userEvent.type(input, "pi");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Épices"]);
    expect(input).toHaveAttribute("aria-activedescendant", screen.getByRole("option").id);
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("epices");
    expect(input).toHaveValue("Épices");
    expect(hidden).toHaveValue("epices");
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("Flèche bas ouvre sur le choix courant, parcourt en boucle ; Échap ferme puis efface", async () => {
    const { input, onValueChange } = await renderCombobox({ defaultValue: "voiles" });
    expect(input).toHaveValue("Voiles et melhfas");
    input.focus();
    await userEvent.keyboard("{ArrowDown}");
    const options = screen.getAllByRole("option");
    expect(input).toHaveAttribute("aria-activedescendant", options[1]?.id);
    expect(options[1]).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(input).toHaveAttribute("aria-activedescendant", options[0]?.id);
    await userEvent.keyboard("{ArrowUp}");
    expect(input).toHaveAttribute("aria-activedescendant", options[3]?.id);
    await userEvent.keyboard("{Escape}");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).toHaveValue("Voiles et melhfas");
    await userEvent.keyboard("{Escape}");
    expect(onValueChange).toHaveBeenLastCalledWith("");
    expect(input).toHaveValue("");
    await userEvent.keyboard("{ArrowUp}");
    expect(input).toHaveAttribute("aria-activedescendant", screen.getAllByRole("option")[3]?.id);
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(input).toHaveAttribute("aria-expanded", "true");
  });

  it("souris : bouton pour ouvrir, clic sur une option, focus gardé", async () => {
    const { input, onValueChange } = await renderCombobox();
    const toggle = screen.getByRole("button", { name: "Afficher les choix" });
    await userEvent.click(toggle);
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "true");
    await userEvent.hover(screen.getByRole("option", { name: "Robes" }));
    await userEvent.click(screen.getByRole("option", { name: "Robes" }));
    expect(onValueChange).toHaveBeenLastCalledWith("robes");
    expect(input).toHaveFocus();
    await userEvent.click(toggle);
    await userEvent.click(toggle);
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("aucun résultat : message annoncé ; sortie du champ : libellé exact choisi, sinon annulé", async () => {
    const { input, onValueChange } = await renderCombobox();
    await userEvent.type(input, "zzz");
    expect(screen.getByRole("status")).toHaveTextContent("Aucun résultat");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await userEvent.tab();
    expect(input).toHaveValue("");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.type(input, "robes");
    await userEvent.tab();
    expect(onValueChange).toHaveBeenLastCalledWith("robes");
    expect(input).toHaveValue("Robes");
  });

  it("erreur, obligatoire, désactivé, en arabe", async () => {
    const { input, container } = await renderCombobox(
      { label: "الفئة", error: "Choisissez une catégorie.", required: true },
      "ar",
    );
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Choisissez une catégorie.");
    expect(input).toBeRequired();
    await userEvent.type(input, "zz");
    expect(screen.getByRole("status")).toHaveTextContent("لا توجد نتائج");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("désactivé", async () => {
    const { input } = await renderCombobox({ disabled: true });
    expect(input).toBeDisabled();
    expect(screen.getByRole("button", { name: "Afficher les choix" })).toBeDisabled();
  });

  it("dans une fenêtre : Échap ferme d'abord la liste, puis la fenêtre, sans perdre le choix", async () => {
    const onValueChange = vi.fn();
    await renderWithProviders(
      <Dialog title="Nouveau produit" defaultOpen>
        <Combobox
          label="Catégorie"
          options={CATEGORIES}
          defaultValue="robes"
          onValueChange={onValueChange}
        />
      </Dialog>,
    );
    const input = screen.getByRole("combobox");
    await userEvent.click(input);
    await userEvent.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute("aria-expanded", "true");

    await userEvent.keyboard("{Escape}");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
