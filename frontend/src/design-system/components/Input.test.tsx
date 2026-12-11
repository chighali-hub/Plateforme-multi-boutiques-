import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Input } from "./Input";

describe("Input", () => {
  it("libellé au-dessus, aide reliée, saisie transmise", async () => {
    const onChange = vi.fn();
    const ref = createRef<HTMLInputElement>();
    const { container } = await renderWithProviders(
      <Input
        ref={ref}
        label="Nom de la boutique"
        name="name"
        hint="Visible par les clients"
        onChange={onChange}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Nom de la boutique" });
    expect(ref.current).toBe(input);
    expect(input).toHaveAttribute("name", "name");
    expect(input).toHaveAccessibleDescription("Visible par les clients");
    expect(input).not.toHaveAttribute("aria-invalid");
    await userEvent.type(input, "Mode Aïcha");
    expect(input).toHaveValue("Mode Aïcha");
    expect(onChange).toHaveBeenCalledTimes(10);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("erreur : aria-invalid, message avec icône lié au champ", async () => {
    const { container } = await renderWithProviders(
      <Input label="Courriel" hint="Pour les reçus" error="Adresse invalide." defaultValue="a@" />,
    );
    const input = screen.getByRole("textbox", { name: "Courriel" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Pour les reçus Adresse invalide.");
    expect(screen.getByText("Adresse invalide.").previousSibling).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("obligatoire : mention visible masquée aux lecteurs d'écran, attribut natif required", async () => {
    await renderWithProviders(<Input label="Nom" required />);
    const input = screen.getByRole("textbox", { name: "Nom" });
    expect(input).toBeRequired();
    const mark = screen.getByText("(obligatoire)");
    expect(mark).toHaveAttribute("aria-hidden", "true");
  });

  it("désactivé : non modifiable, ignoré par Tab", async () => {
    await renderWithProviders(
      <>
        <Input label="Désactivé" disabled defaultValue="fixe" />
        <Input label="Suivant" />
      </>,
    );
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: "Suivant" })).toHaveFocus();
    expect(screen.getByRole("textbox", { name: "Désactivé" })).toBeDisabled();
  });

  it("compteur de caractères en chiffres latins, contrôlé ou non", async () => {
    const { rerender } = await renderWithProviders(
      <Input label="Titre" maxLength={20} showCount defaultValue="abc" />,
    );
    expect(screen.getByText("3 / 20")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox"), "de");
    expect(screen.getByText("5 / 20")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("5 / 20");
    rerender(<Input label="Titre" maxLength={20} showCount value="1234567" onChange={() => {}} />);
    expect(screen.getByText("7 / 20")).toBeInTheDocument();
  });

  it("en arabe : textes traduits, compteur en chiffres latins", async () => {
    const { container } = await renderWithProviders(
      <Input label="الاسم" required maxLength={10} showCount defaultValue="مرحبا" />,
      { lang: "ar" },
    );
    expect(screen.getByText("5 / 10")).toBeInTheDocument();
    expect(screen.getByText(/إلزامي/)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("cadre en ltr et éléments ajoutés pour un numéro", async () => {
    await renderWithProviders(<Input label="N°" frameDir="ltr" startAddon={<span>+222</span>} />, {
      lang: "ar",
    });
    expect(screen.getByRole("textbox").parentElement).toHaveAttribute("dir", "ltr");
    expect(screen.getByText("+222")).toBeInTheDocument();
  });
});
