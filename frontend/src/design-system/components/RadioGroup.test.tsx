import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { RadioGroup } from "./RadioGroup";

const OPTIONS = [
  { value: "pickup", label: "Retrait en boutique" },
  { value: "delivery", label: "Livraison", hint: "Nouakchott uniquement" },
  { value: "post", label: "Envoi postal", disabled: true },
] as const;

describe("RadioGroup", () => {
  it("groupe nommé par sa légende, flèches pour changer de choix", async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLFieldSetElement>();
    const { container } = await renderWithProviders(
      <RadioGroup
        ref={ref}
        label="Mode de livraison"
        name="delivery"
        options={OPTIONS}
        defaultValue="pickup"
        hint="Modifiable jusqu'à la confirmation"
        onValueChange={onValueChange}
      />,
    );
    const group = screen.getByRole("group", { name: "Mode de livraison" });
    expect(ref.current).toBe(group);
    expect(group).toHaveAccessibleDescription("Modifiable jusqu'à la confirmation");
    const pickup = screen.getByRole("radio", { name: "Retrait en boutique" });
    expect(pickup).toBeChecked();
    expect(screen.getByRole("radio", { name: "Livraison" })).toHaveAccessibleDescription(
      "Nouakchott uniquement",
    );
    await userEvent.tab();
    expect(pickup).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Livraison" })).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith("delivery");
    expect(screen.getByRole("radio", { name: "Envoi postal" })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("contrôlé, obligatoire avec erreur, horizontal, en arabe", async () => {
    const { container } = await renderWithProviders(
      <RadioGroup
        label="طريقة الدفع"
        name="payment"
        options={[
          { value: "cash", label: "نقدًا" },
          { value: "bankily", label: "Bankily" },
        ]}
        value="bankily"
        orientation="horizontal"
        required
        error="Choisissez un mode de paiement."
      />,
      { lang: "ar" },
    );
    const group = screen.getByRole("group", { name: "طريقة الدفع" });
    expect(group).toHaveAccessibleDescription("Choisissez un mode de paiement.");
    expect(screen.getByRole("radio", { name: "Bankily" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "نقدًا" })).toBeRequired();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("désactivé en entier", async () => {
    await renderWithProviders(<RadioGroup label="Choix" name="c" options={OPTIONS} disabled />);
    expect(screen.getByRole("group")).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Livraison" })).toBeDisabled();
  });
});
