import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Button } from "./Button";
import { DialogClose } from "./DialogClose";
import { Drawer } from "./Drawer";
import { SpaceRoot } from "./SpaceRoot";

function Example({ hideTitle = false, size }: { hideTitle?: boolean; size?: "md" | "full" }) {
  return (
    <SpaceRoot space="public">
      <Drawer
        title="Votre panier"
        description="Mode Aïcha · 2 articles"
        hideTitle={hideTitle}
        size={size}
        trigger={<Button>Panier</Button>}
        footer={
          <DialogClose>
            <Button>Commander</Button>
          </DialogClose>
        }
      >
        <a href="#produit">Voile bleu</a>
      </Drawer>
    </SpaceRoot>
  );
}

describe("Drawer", () => {
  it("glisse depuis le côté fin (droite en français), focus enfermé et rendu", async () => {
    const user = userEvent.setup();
    const { container } = await renderWithProviders(<Example />);
    const opener = screen.getByRole("button", { name: "Panier" });
    await user.click(opener);
    const drawer = screen.getByRole("dialog", { name: "Votre panier" });
    expect(drawer).toHaveAccessibleDescription("Mode Aïcha · 2 articles");
    expect(drawer).toHaveClass(
      "end-0",
      "[--drawer-from:100%]",
      "rtl:[--drawer-from:-100%]",
      "data-[state=open]:animate-drawer-in",
      "max-w-sm",
    );
    expect(document.body).toHaveAttribute("data-scroll-locked");
    expect(await axe(container)).toHaveNoViolations();

    const link = within(drawer).getByRole("link", { name: "Voile bleu" });
    const order = within(drawer).getByRole("button", { name: "Commander" });
    const close = within(drawer).getByRole("button", { name: "Fermer" });
    link.focus();
    await user.tab();
    expect(order).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab();
    expect(link).toHaveFocus();
    await user.tab({ shift: true });
    expect(close).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("en arabe : page de droite à gauche, le tiroir part de la gauche (côté fin)", async () => {
    const user = userEvent.setup();
    const { container } = await renderWithProviders(<Example size="full" />, { lang: "ar" });
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    await user.click(screen.getByRole("button", { name: "Panier" }));
    const drawer = screen.getByRole("dialog", { name: "Votre panier" });
    // `end-0` = gauche en rtl ; la variable de départ passe à -100 %.
    expect(drawer).toHaveClass("end-0", "rtl:[--drawer-from:-100%]", "sm:max-w-sm");
    expect(within(drawer).getByRole("button", { name: "إغلاق" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("titre masqué à l'écran mais toujours nom du tiroir", async () => {
    const user = userEvent.setup();
    await renderWithProviders(<Example hideTitle />);
    await user.click(screen.getByRole("button", { name: "Panier" }));
    const drawer = screen.getByRole("dialog", { name: "Votre panier" });
    expect(within(drawer).getByText("Votre panier").closest(".sr-only")).not.toBeNull();
  });
});
