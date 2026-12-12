import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Button } from "./Button";
import { SpaceRoot } from "./SpaceRoot";
import { Tooltip } from "./Tooltip";

describe("Tooltip", () => {
  it("au focus clavier : complément relié au bouton déjà nommé, Échap ferme", async () => {
    const user = userEvent.setup();
    const { container } = await renderWithProviders(
      <SpaceRoot space="public">
        <Tooltip content="Rechercher un produit (raccourci : /)">
          <Button size="icon" aria-label="Rechercher">
            ?
          </Button>
        </Tooltip>
      </SpaceRoot>,
    );
    const button = screen.getByRole("button", { name: "Rechercher" });
    await user.tab();
    expect(button).toHaveFocus();
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("Rechercher un produit (raccourci : /)");
    // Le nom du bouton ne dépend pas de l'infobulle (jamais seule porteuse d'information).
    expect(button).toHaveAccessibleName("Rechercher");
    expect(button).toHaveAccessibleDescription("Rechercher un produit (raccourci : /)");
    expect(await axe(container)).toHaveNoViolations();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("au survol après un court délai, en arabe", async () => {
    const user = userEvent.setup();
    await renderWithProviders(
      <SpaceRoot space="admin">
        <Tooltip content="ينسخ رمز الدفع" side="bottom">
          <Button>نسخ</Button>
        </Tooltip>
      </SpaceRoot>,
      { lang: "ar" },
    );
    await user.hover(screen.getByRole("button", { name: "نسخ" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("ينسخ رمز الدفع");
    await user.unhover(screen.getByRole("button", { name: "نسخ" }));
  });
});
