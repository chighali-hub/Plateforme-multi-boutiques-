import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { AlertDialog, type AlertDialogProps } from "./AlertDialog";
import { Button } from "./Button";
import { SpaceRoot } from "./SpaceRoot";
import { Textarea } from "./Textarea";

function Example(props: Partial<AlertDialogProps>) {
  return (
    <SpaceRoot space="admin">
      <AlertDialog
        title="Bloquer la boutique TechShop ?"
        description="Elle disparaît du site. Ses données sont conservées."
        confirmLabel="Bloquer la boutique"
        onConfirm={vi.fn()}
        trigger={<Button variant="danger">Bloquer</Button>}
        {...props}
      />
    </SpaceRoot>
  );
}

describe("AlertDialog", () => {
  it("destructrice : focus initial sur « Annuler », bouton danger, Échap annule", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const { container } = await renderWithProviders(<Example onConfirm={onConfirm} />);
    const opener = screen.getByRole("button", { name: "Bloquer" });
    await user.click(opener);
    const dialog = screen.getByRole("alertdialog", { name: "Bloquer la boutique TechShop ?" });
    expect(dialog).toHaveAccessibleDescription(
      "Elle disparaît du site. Ses données sont conservées.",
    );
    const cancel = within(dialog).getByRole("button", { name: "Annuler" });
    const confirm = within(dialog).getByRole("button", { name: "Bloquer la boutique" });
    expect(cancel).toHaveFocus();
    expect(confirm).toHaveClass("bg-danger-solid");
    expect(await axe(container)).toHaveNoViolations();
    // Piège du focus.
    await user.tab();
    expect(confirm).toHaveFocus();
    await user.tab();
    expect(cancel).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("confirmation asynchrone : chargement, puis fermeture", async () => {
    const user = userEvent.setup();
    let finish = () => {};
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const onOpenChange = vi.fn();
    await renderWithProviders(<Example onConfirm={onConfirm} onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: "Bloquer" }));
    const confirm = screen.getByRole("button", { name: "Bloquer la boutique" });
    await user.click(confirm);
    expect(confirm).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Annuler" })).toBeDisabled();
    // Échap ignoré pendant l'envoi.
    await user.keyboard("{Escape}");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    finish();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("échec : la fenêtre reste ouverte pour afficher l'erreur", async () => {
    const user = userEvent.setup();
    await renderWithProviders(<Example onConfirm={() => Promise.reject(new Error("refus"))} />);
    await user.click(screen.getByRole("button", { name: "Bloquer" }));
    await user.click(screen.getByRole("button", { name: "Bloquer la boutique" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bloquer la boutique" })).not.toHaveAttribute(
      "aria-busy",
    );
  });

  it("focus initial sur le champ motif (09 §19 D)", async () => {
    function WithReason() {
      const ref = useRef<HTMLTextAreaElement>(null);
      return (
        <Example initialFocusRef={ref}>
          <Textarea ref={ref} label="Motif" required />
        </Example>
      );
    }
    const user = userEvent.setup();
    await renderWithProviders(<WithReason />);
    await user.click(screen.getByRole("button", { name: "Bloquer" }));
    expect(screen.getByRole("textbox", { name: "Motif" })).toHaveFocus();
  });

  it("neutre, en arabe : bouton en accent, Annuler traduit, Entrée confirme", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const { container } = await renderWithProviders(
      <Example
        tone="neutral"
        title="تسجيل الخروج؟"
        description="ستحتاج إلى إدخال كلمة المرور."
        confirmLabel="تسجيل الخروج"
        onConfirm={onConfirm}
        trigger={<Button>خروج</Button>}
      />,
      { lang: "ar" },
    );
    await user.click(screen.getByRole("button", { name: "خروج" }));
    const confirm = screen.getByRole("button", { name: "تسجيل الخروج" });
    expect(confirm).toHaveClass("bg-primary");
    expect(screen.getByRole("button", { name: "إلغاء" })).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
    confirm.focus();
    await user.keyboard("{Enter}");
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
