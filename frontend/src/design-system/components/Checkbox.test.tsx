import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("Espace coche et décoche, clic sur le libellé, ref et name transmis", async () => {
    const onChange = vi.fn();
    const ref = createRef<HTMLInputElement>();
    const { container } = await renderWithProviders(
      <Checkbox
        ref={ref}
        label="Accepter les conditions"
        name="cgu"
        onChange={onChange}
        hint="Lues avant la commande"
      />,
    );
    const box = screen.getByRole("checkbox", { name: "Accepter les conditions" });
    expect(ref.current).toBe(box);
    expect(box).toHaveAttribute("name", "cgu");
    expect(box).toHaveAccessibleDescription("Lues avant la commande");
    await userEvent.tab();
    expect(box).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(box).toBeChecked();
    await userEvent.click(screen.getByText("Accepter les conditions"));
    expect(box).not.toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("état en partie coché", async () => {
    const { rerender } = await renderWithProviders(<Checkbox label="Tout" indeterminate />);
    expect(screen.getByRole("checkbox")).toHaveProperty("indeterminate", true);
    expect(screen.getByRole("checkbox")).toBePartiallyChecked();
    rerender(<Checkbox label="Tout" />);
    expect(screen.getByRole("checkbox")).toHaveProperty("indeterminate", false);
  });

  it("obligatoire avec erreur, désactivé, en arabe", async () => {
    const { container } = await renderWithProviders(
      <>
        <Checkbox label="أوافق" required error="Cochez la case." />
        <Checkbox label="معطل" disabled defaultChecked />
      </>,
      { lang: "ar" },
    );
    const box = screen.getByRole("checkbox", { name: "أوافق" });
    expect(box).toBeRequired();
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box).toHaveAccessibleDescription("Cochez la case.");
    expect(screen.getByText(/إلزامي/)).toHaveAttribute("aria-hidden", "true");
    const disabled = screen.getByRole("checkbox", { name: "معطل" });
    expect(disabled).toBeDisabled();
    expect(disabled).toBeChecked();
    expect(await axe(container)).toHaveNoViolations();
  });
});
