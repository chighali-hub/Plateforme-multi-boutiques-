import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { InlineError } from "./InlineError";

describe("InlineError", () => {
  it.each([
    ["fr", "Saisissez un numéro mauritanien de 8 chiffres."],
    ["ar", "أدخل رقمًا موريتانيًا من 8 أرقام."],
  ] as const)(
    "sous un champ : texte danger, icône décorative, relié par id (%s)",
    async (lang, text) => {
      const { container } = await renderWithProviders(
        <>
          <input aria-label="Téléphone" aria-describedby="err" aria-invalid="true" />
          <InlineError id="err">{text}</InlineError>
        </>,
        { lang },
      );
      const message = screen.getByText(text).closest("p");
      expect(message).toHaveAttribute("id", "err");
      expect(message).toHaveClass("text-danger");
      expect(message?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      expect(screen.getByRole("textbox")).toHaveAccessibleDescription(text);
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    },
  );

  it("en tête de formulaire : bloc annoncé (role=alert) sur fond danger doux", async () => {
    await renderWithProviders(
      <InlineError variant="form">E-mail ou mot de passe incorrect.</InlineError>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("E-mail ou mot de passe incorrect.");
    expect(alert).toHaveClass("bg-danger-soft", "text-text");
  });
});
