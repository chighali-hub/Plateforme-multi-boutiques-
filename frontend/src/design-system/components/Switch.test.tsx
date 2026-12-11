import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Switch } from "./Switch";

describe("Switch", () => {
  it("rôle switch, Espace bascule, aide reliée", async () => {
    const onChange = vi.fn();
    const { container } = await renderWithProviders(
      <Switch
        label="Boutique ouverte"
        name="open"
        hint="Les clients peuvent commander"
        onChange={onChange}
      />,
    );
    const toggle = screen.getByRole("switch", { name: "Boutique ouverte" });
    expect(toggle).not.toBeChecked();
    expect(toggle).toHaveAccessibleDescription("Les clients peuvent commander");
    await userEvent.tab();
    await userEvent.keyboard(" ");
    expect(toggle).toBeChecked();
    expect(onChange).toHaveBeenCalledOnce();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("le curseur va vers la fin de la ligne, inversé en arabe", async () => {
    const { container } = await renderWithProviders(
      <>
        <Switch label="إشعارات" defaultChecked />
        <Switch label="معطل" disabled error="Indisponible." />
      </>,
      { lang: "ar" },
    );
    const thumb = screen.getByRole("switch", { name: "إشعارات" }).nextElementSibling;
    expect(thumb).toHaveClass("peer-checked:translate-x-5", "rtl:peer-checked:-translate-x-5");
    const disabled = screen.getByRole("switch", { name: "معطل" });
    expect(disabled).toBeDisabled();
    expect(disabled).toHaveAttribute("aria-invalid", "true");
    expect(await axe(container)).toHaveNoViolations();
  });
});
