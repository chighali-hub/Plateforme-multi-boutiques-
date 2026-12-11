import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Select } from "./Select";

const CITIES = [
  { value: "nkc", label: "Nouakchott" },
  { value: "ndb", label: "Nouadhibou" },
  { value: "rosso", label: "Rosso", disabled: true },
  { value: "kiffa", label: "Kiffa" },
];

describe("Select", () => {
  it("bouton nommé par le libellé, texte indicatif traduit, aide reliée", async () => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = await renderWithProviders(
      <Select ref={ref} label="Ville" options={CITIES} hint="Ville de livraison" />,
    );
    const trigger = screen.getByRole("combobox", { name: "Ville" });
    expect(ref.current).toBe(trigger);
    expect(trigger).toHaveTextContent("Choisir…");
    expect(trigger).toHaveAccessibleDescription("Ville de livraison");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("clavier : Entrée ouvre, flèches parcourent (option désactivée sautée), Entrée choisit", async () => {
    const onValueChange = vi.fn();
    const { container } = await renderWithProviders(
      <form aria-label="Livraison">
        <Select label="Ville" name="city" options={CITIES} onValueChange={onValueChange} />
      </form>,
    );
    const trigger = screen.getByRole("combobox", { name: "Ville" });
    await userEvent.tab();
    expect(trigger).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    const listbox = await screen.findByRole("listbox");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(await axe(container)).toHaveNoViolations();
    // La liste reste dans l'espace (pas de portail) : elle hérite des jetons de `data-space`.
    expect(container.contains(listbox)).toBe(true);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("kiffa");
    expect(trigger).toHaveTextContent("Kiffa");
    expect(trigger).toHaveFocus();
    expect(container.querySelector<HTMLSelectElement>('select[name="city"]')).toHaveValue("kiffa");
  });

  it("Échap ferme sans changer le choix", async () => {
    await renderWithProviders(<Select label="Ville" options={CITIES} defaultValue="ndb" />);
    const trigger = screen.getByRole("combobox", { name: "Ville" });
    trigger.focus();
    await userEvent.keyboard(" ");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Nouadhibou" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await userEvent.keyboard("{ArrowUp}{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent("Nouadhibou");
  });

  it("erreur, obligatoire, désactivé, en arabe", async () => {
    const { container } = await renderWithProviders(
      <form aria-label="نموذج">
        <Select label="المدينة" options={CITIES} required error="Choisissez une ville." name="c" />
        <Select label="معطل" options={CITIES} disabled />
      </form>,
      { lang: "ar" },
    );
    const trigger = screen.getByRole("combobox", { name: "المدينة" });
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveAccessibleDescription("Choisissez une ville.");
    expect(trigger).toHaveAttribute("dir", "rtl");
    expect(trigger).toHaveTextContent("اختر…");
    expect(container.querySelector('select[name="c"]')).toBeRequired();
    expect(screen.getByRole("combobox", { name: "معطل" })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
  });
});
