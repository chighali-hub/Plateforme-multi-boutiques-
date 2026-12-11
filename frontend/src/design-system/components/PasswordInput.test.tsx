import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { PasswordInput } from "./PasswordInput";

describe("PasswordInput", () => {
  it("masqué par défaut, bouton bascule au clavier", async () => {
    const { container } = await renderWithProviders(
      <PasswordInput label="Mot de passe" name="password" />,
    );
    const input = screen.getByLabelText("Mot de passe");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("autocomplete", "current-password");
    await userEvent.type(input, "s3cret!");
    const toggle = screen.getByRole("button", { name: "Afficher le mot de passe" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveAttribute("aria-controls", input.id);
    await userEvent.tab();
    expect(toggle).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(input).toHaveAttribute("type", "text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard(" ");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveValue("s3cret!");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("nouveau mot de passe, erreur, désactivé, en arabe", async () => {
    const { container } = await renderWithProviders(
      <PasswordInput
        label="كلمة المرور"
        autoComplete="new-password"
        error="8 caractères au moins."
        disabled
      />,
      { lang: "ar" },
    );
    const input = screen.getByLabelText("كلمة المرور");
    expect(input).toHaveAttribute("autocomplete", "new-password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("button", { name: "إظهار كلمة المرور" })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
  });
});
