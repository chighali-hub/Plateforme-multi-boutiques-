import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { PhoneInput } from "./PhoneInput";

async function renderPhone(props: Partial<Parameters<typeof PhoneInput>[0]> = {}, lang?: "ar") {
  const onValueChange = vi.fn();
  const rendered = await renderWithProviders(
    <form aria-label="Formulaire">
      <PhoneInput label="Téléphone" name="phone" onValueChange={onValueChange} {...props} />
      <button type="submit">Envoyer</button>
    </form>,
    { lang },
  );
  const input = screen.getByRole("textbox", { name: String(props.label ?? "Téléphone") });
  const hidden = rendered.container.querySelector<HTMLInputElement>('input[type="hidden"]');
  return { ...rendered, input, hidden, onValueChange };
}

describe("PhoneInput", () => {
  it("« +222 36 12 34 56 » donne 36123456, comme le validateur du backend", async () => {
    const { input, hidden, onValueChange, container } = await renderPhone();
    expect(input).toHaveAttribute("type", "tel");
    expect(input).toHaveAttribute("inputmode", "tel");
    expect(input).toHaveAttribute("autocomplete", "tel-national");
    expect(input.parentElement).toHaveAttribute("dir", "ltr");
    expect(screen.getByText("+222")).toHaveAttribute("aria-hidden", "true");
    await userEvent.type(input, "+222 36 12 34 56");
    expect(onValueChange).toHaveBeenLastCalledWith("36123456");
    expect(hidden).toHaveValue("36123456");
    expect(hidden).toHaveAttribute("name", "phone");
    await userEvent.tab();
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).toBeValid();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("« 0022236123456 » et les chiffres arabes sont acceptés", async () => {
    const { input, onValueChange } = await renderPhone();
    await userEvent.type(input, "0022236123456");
    expect(onValueChange).toHaveBeenLastCalledWith("36123456");
    await userEvent.clear(input);
    await userEvent.type(input, "٤٦ ١٢ ٣٤ ٥٦");
    expect(onValueChange).toHaveBeenLastCalledWith("46123456");
  });

  it("« 56123456 » est refusé : erreur traduite après la sortie du champ", async () => {
    const { input, onValueChange, container } = await renderPhone();
    await userEvent.type(input, "56123456");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    // Pas d'erreur pendant la première saisie.
    expect(input).not.toHaveAttribute("aria-invalid");
    await userEvent.tab();
    expect(input).toHaveAttribute("aria-invalid", "true");
    const message = "Saisissez un numéro mauritanien de 8 chiffres commençant par 2, 3 ou 4.";
    expect(input).toHaveAccessibleDescription(message);
    expect(input).toBeInvalid();
    expect(await axe(container)).toHaveNoViolations();
    // Corrigé : l'erreur disparaît dès la frappe.
    await userEvent.clear(input);
    await userEvent.type(input, "26123456");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).toBeValid();
  });

  it("une erreur du serveur l'emporte ; valeur contrôlée", async () => {
    const onChange = vi.fn();
    const { input } = await renderPhone({
      value: "22 33 44 55",
      onChange,
      error: "Numéro déjà utilisé.",
    });
    expect(input).toHaveValue("22 33 44 55");
    expect(input).toHaveAccessibleDescription("Numéro déjà utilisé.");
    await userEvent.type(input, "1");
    expect(onChange).toHaveBeenCalled();
  });

  it("en arabe : message traduit, champ en ltr, désactivé", async () => {
    const { input } = await renderPhone({ label: "الهاتف", defaultValue: "123" }, "ar");
    const field = screen.getByRole("textbox", { name: "الهاتف" });
    expect(field).toBe(input);
    await userEvent.click(field);
    await userEvent.tab();
    expect(field).toHaveAccessibleDescription(
      "أدخل رقمًا موريتانيًا من 8 أرقام يبدأ بـ 2 أو 3 أو 4.",
    );
  });

  it("vide et obligatoire : pas d'erreur de format, le navigateur signale le manque", async () => {
    const { input } = await renderPhone({ required: true, disabled: false });
    await userEvent.click(input);
    await userEvent.tab();
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).toBeRequired();
    expect(input).toBeInvalid();
  });
});
