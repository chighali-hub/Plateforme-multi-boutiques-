import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { DialogClose } from "./DialogClose";
import { Input } from "./Input";
import { SpaceRoot } from "./SpaceRoot";

function Example({ space = "public" as const, onOpenChange = vi.fn() }) {
  return (
    <SpaceRoot space={space}>
      <p>Contenu de la page</p>
      <Dialog
        title="Adresse de livraison"
        description="Elle sera utilisée pour vos commandes."
        trigger={<Button>Modifier l'adresse</Button>}
        onOpenChange={onOpenChange}
        footer={
          <DialogClose>
            <Button variant="outline">Annuler</Button>
          </DialogClose>
        }
      >
        <Input label="Destinataire" />
      </Dialog>
    </SpaceRoot>
  );
}

describe("Dialog", () => {
  it("s'ouvre au clavier, titre et description reliés, focus enfermé, Échap rend le focus", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = await renderWithProviders(<Example onOpenChange={onOpenChange} />);
    const opener = screen.getByRole("button", { name: "Modifier l'adresse" });
    opener.focus();
    await user.keyboard("{Enter}");

    const dialog = screen.getByRole("dialog", { name: "Adresse de livraison" });
    expect(dialog).toHaveAccessibleDescription("Elle sera utilisée pour vos commandes.");
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    // Rendu dans la racine de l'espace : jetons Oasis ou Registre conservés.
    expect(dialog.closest("[data-space]")).toHaveAttribute("data-space", "public");
    expect(dialog).toHaveClass("data-[state=open]:animate-dialog-in");
    expect(await axe(container)).toHaveNoViolations();

    // Piège du focus : Tab et Maj+Tab restent dans la fenêtre.
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    const field = within(dialog).getByRole("textbox", { name: "Destinataire" });
    const cancel = within(dialog).getByRole("button", { name: "Annuler" });
    const close = within(dialog).getByRole("button", { name: "Fermer" });
    field.focus();
    await user.tab();
    expect(cancel).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab();
    expect(field).toHaveFocus();
    await user.tab({ shift: true });
    expect(close).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("bloque le défilement de la page et masque le reste aux lecteurs d'écran", async () => {
    const user = userEvent.setup();
    await renderWithProviders(<Example />);
    await user.click(screen.getByRole("button", { name: "Modifier l'adresse" }));
    expect(document.body).toHaveAttribute("data-scroll-locked");
    expect(screen.getByText("Contenu de la page")).toHaveAttribute("aria-hidden", "true");
    await user.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body).not.toHaveAttribute("data-scroll-locked");
  });

  it("bouton Fermer, sans description, contrôlée, en arabe dans le Registre", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = await renderWithProviders(
      <SpaceRoot space="admin">
        <Dialog title="تعديل" open onOpenChange={onOpenChange} size="sm">
          <p>نص</p>
        </Dialog>
      </SpaceRoot>,
      { lang: "ar" },
    );
    const dialog = screen.getByRole("dialog", { name: "تعديل" });
    expect(dialog).not.toHaveAttribute("aria-describedby");
    expect(dialog).toHaveClass("max-w-sm");
    expect(dialog.closest("[data-space]")).toHaveAttribute("data-space", "admin");
    expect(await axe(container)).toHaveNoViolations();
    await user.click(within(dialog).getByRole("button", { name: "إغلاق" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
