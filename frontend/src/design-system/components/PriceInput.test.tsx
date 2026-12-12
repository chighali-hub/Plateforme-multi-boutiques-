import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { PriceInput } from "./PriceInput";

async function renderPrice(props: Partial<Parameters<typeof PriceInput>[0]> = {}, lang?: "ar") {
  const onValueChange = vi.fn();
  const rendered = await renderWithProviders(
    <PriceInput label="Prix" name="price" onValueChange={onValueChange} {...props} />,
    { lang },
  );
  const input = screen.getByRole("textbox");
  const hidden = rendered.container.querySelector<HTMLInputElement>('input[type="hidden"]');
  return { ...rendered, input, hidden, onValueChange };
}

describe("PriceInput", () => {
  it("« 2 500 » est accepté : 2500 envoyé, suffixe MRU, clavier numérique, ltr", async () => {
    const { input, hidden, onValueChange, container } = await renderPrice();
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).toHaveClass("text-end", "tabular-nums");
    expect(input.parentElement).toHaveAttribute("dir", "ltr");
    expect(screen.getByText("MRU")).toBeInTheDocument();
    await userEvent.type(input, "2 500");
    expect(onValueChange).toHaveBeenLastCalledWith(2500);
    expect(hidden).toHaveValue("2500");
    await userEvent.tab();
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("« 2500.5 » est refusé : montant entier demandé", async () => {
    const { input, onValueChange, container } = await renderPrice();
    await userEvent.type(input, "2500.5");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await userEvent.tab();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Saisissez un montant entier, sans décimales.");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("« 0 » est refusé : bornes formatées dans le message", async () => {
    const { input } = await renderPrice();
    await userEvent.type(input, "0");
    await userEvent.tab();
    expect(input).toHaveAccessibleDescription(
      "Le montant doit être compris entre 1 et 100 000 000 MRU.",
    );
  });

  it("bornes propres (montant reçu à partir de 0), chiffres arabes, en arabe", async () => {
    const { input, onValueChange } = await renderPrice(
      { min: 0, max: 5000, label: "المبلغ" },
      "ar",
    );
    await userEvent.type(input, "٠");
    expect(onValueChange).toHaveBeenLastCalledWith(0);
    await userEvent.type(input, "٩٩٩٩");
    await userEvent.tab();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toBeTruthy();
    expect(screen.getByText(/يجب أن يكون المبلغ بين 0 و5[^0-9]?000 MRU/)).toBeInTheDocument();
  });

  it("désactivé et obligatoire", async () => {
    const { input } = await renderPrice({ disabled: true, required: true, defaultValue: "100" });
    expect(input).toBeDisabled();
    expect(input).toBeRequired();
    expect(input).toHaveValue("100");
  });
});
