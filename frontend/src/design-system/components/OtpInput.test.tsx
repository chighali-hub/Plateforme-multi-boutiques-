import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { OtpInput } from "./OtpInput";

function cells(container: HTMLElement) {
  return [...container.querySelectorAll("[data-otp-cell]")].map((cell) => cell.textContent);
}

describe("OtpInput", () => {
  it("six cases, un seul champ nommé, remplissage automatique du code", async () => {
    const { container } = await renderWithProviders(
      <OtpInput label="Code reçu par e-mail" name="code" hint="Valable 10 minutes" />,
    );
    const input = screen.getByRole("textbox", { name: "Code reçu par e-mail" });
    expect(container.querySelectorAll("[data-otp-cell]")).toHaveLength(6);
    expect(input).toHaveAttribute("autocomplete", "one-time-code");
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).toHaveAttribute("name", "code");
    expect(input).toHaveAttribute("pattern", "[0-9]{6}");
    expect(input).toHaveAccessibleDescription("Valable 10 minutes");
    expect(input.parentElement).toHaveAttribute("dir", "ltr");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("frappe : un chiffre par case, lettres ignorées, Retour arrière efface", async () => {
    const onChange = vi.fn();
    const { container } = await renderWithProviders(<OtpInput label="Code" onChange={onChange} />);
    const input = screen.getByRole("textbox", { name: "Code" });
    await userEvent.click(input);
    await userEvent.keyboard("12a3");
    expect(cells(container)).toEqual(["1", "2", "3", "", "", ""]);
    expect(onChange).toHaveBeenLastCalledWith("123");
    await userEvent.keyboard("{Backspace}");
    expect(cells(container)).toEqual(["1", "2", "", "", "", ""]);
  });

  it("collage d'un code complet : toutes les cases remplies, onComplete appelé", async () => {
    const onComplete = vi.fn();
    const { container } = await renderWithProviders(
      <OtpInput label="Code" onComplete={onComplete} />,
    );
    const input = screen.getByRole("textbox", { name: "Code" });
    await userEvent.click(input);
    await userEvent.paste("Votre code : 482 913");
    expect(cells(container)).toEqual(["4", "8", "2", "9", "1", "3"]);
    expect(input).toHaveValue("482913");
    expect(onComplete).toHaveBeenCalledExactlyOnceWith("482913");
    // Septième chiffre ignoré, pas de second appel.
    await userEvent.keyboard("7");
    expect(input).toHaveValue("482913");
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("chiffres arabes convertis en chiffres latins", async () => {
    await renderWithProviders(<OtpInput label="الرمز" />, { lang: "ar" });
    const input = screen.getByRole("textbox", { name: "الرمز" });
    fireEvent.change(input, { target: { value: "١٢٣٤٥٦" } });
    expect(input).toHaveValue("123456");
  });

  it("contrôlé, erreur, désactivé", async () => {
    const { container } = await renderWithProviders(
      <OtpInput label="Code" value="12" error="Code incorrect." disabled required />,
    );
    const input = screen.getByRole("textbox", { name: "Code" });
    expect(cells(container)).toEqual(["1", "2", "", "", "", ""]);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Code incorrect.");
    expect(input).toBeDisabled();
    expect(input).toBeRequired();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("la case active est soulignée quand le champ a le focus", async () => {
    const { container } = await renderWithProviders(<OtpInput label="Code" defaultValue="12" />);
    const third = container.querySelectorAll("[data-otp-cell]")[2];
    expect(third).not.toHaveClass("outline-ring");
    await userEvent.tab();
    expect(third).toHaveClass("outline-ring");
    await userEvent.tab();
    expect(third).not.toHaveClass("outline-ring");
  });
});
