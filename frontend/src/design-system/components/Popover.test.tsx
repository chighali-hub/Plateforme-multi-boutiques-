import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { Popover } from "./Popover";
import { SpaceRoot } from "./SpaceRoot";

describe("Popover", () => {
  it("Entrée ouvre, contenu nommé et interactif, Échap ferme et rend le focus", async () => {
    const user = userEvent.setup();
    const { container } = await renderWithProviders(
      <SpaceRoot space="admin">
        <Popover label="Filtres" trigger={<Button variant="outline">Filtres</Button>}>
          <Checkbox label="En stock seulement" />
        </Popover>
      </SpaceRoot>,
    );
    const trigger = screen.getByRole("button", { name: "Filtres" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    trigger.focus();
    await user.keyboard("{Enter}");
    const panel = screen.getByRole("dialog", { name: "Filtres" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(panel.closest("[data-space]")).toHaveAttribute("data-space", "admin");
    expect(panel).toHaveClass("data-[state=open]:animate-pop-in");
    expect(await axe(container)).toHaveNoViolations();
    await user.tab();
    expect(screen.getByRole("checkbox", { name: "En stock seulement" })).toHaveFocus();
    await user.keyboard(" ");
    expect(screen.getByRole("checkbox")).toBeChecked();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("clic à l'extérieur ferme ; en arabe, sens rtl ; contrôlé", async () => {
    const user = userEvent.setup();
    await renderWithProviders(
      <SpaceRoot space="public">
        <p>Dehors</p>
        <Popover label="تصفية" trigger={<Button>تصفية</Button>}>
          <p>محتوى</p>
        </Popover>
      </SpaceRoot>,
      { lang: "ar" },
    );
    await user.click(screen.getByRole("button", { name: "تصفية" }));
    expect(screen.getByRole("dialog", { name: "تصفية" })).toHaveAttribute("dir", "rtl");
    await user.click(screen.getByText("Dehors"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
