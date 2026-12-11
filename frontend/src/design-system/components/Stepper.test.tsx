import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Stepper } from "./Stepper";

const STEPS = [
  { label: "Votre compte", description: "E-mail" },
  { label: "Votre boutique" },
  { label: "Vérification" },
];

describe("Stepper", () => {
  it("liste ordonnée, étape en cours annoncée, étapes terminées cochées", async () => {
    const { container } = await renderWithProviders(<Stepper steps={STEPS} current={1} />);
    const nav = screen.getByRole("navigation", { name: "Étapes" });
    expect(within(nav).getByText("Étape 2 sur 3")).toBeInTheDocument();
    const items = within(nav).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).not.toHaveAttribute("aria-current");
    expect(items[0]).toHaveTextContent("Votre compte (terminée)");
    expect(items[0]?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(items[1]).toHaveTextContent("2Votre boutique (en cours)");
    expect(items[2]).toHaveTextContent("3Vérification");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("toutes terminées ; en arabe, chiffres latins", async () => {
    await renderWithProviders(<Stepper steps={STEPS} current={3} />, { lang: "ar" });
    expect(screen.getByText("الخطوة 3 من 3")).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { current: "step" })).not.toBeInTheDocument();
    expect(screen.getAllByText(/مكتملة/)).toHaveLength(3);
  });
});
