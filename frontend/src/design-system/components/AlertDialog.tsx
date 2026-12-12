import * as RadixAlertDialog from "@radix-ui/react-alert-dialog";
import { type ReactNode, type RefObject, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";

import { Button } from "./Button";
import { OVERLAY, RAISED_SURFACE } from "./overlayStyles";
import { useSpaceContainer } from "./spaceContainer";

export interface AlertDialogProps {
  /** Question qui nomme l'action et son sujet (« Bloquer la boutique TechShop ? », 09 §19 D). */
  title: ReactNode;
  /** Ce qui arrive après confirmation. */
  description: ReactNode;
  /** Verbe de l'action (« Bloquer la boutique »), jamais « OK ». */
  confirmLabel: string;
  cancelLabel?: string;
  /** `danger` : action destructrice (motif D) ; `neutral` : bouton en accent (motif E). */
  tone?: "danger" | "neutral";
  /**
   * Action confirmée. Promesse : le bouton reste en chargement, la fenêtre se ferme quand elle
   * se résout ; si elle échoue, la fenêtre reste ouverte (l'erreur s'affiche dans `children`).
   */
  onConfirm: () => void | Promise<void>;
  trigger?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Élément qui reçoit le focus à l'ouverture (champ « motif ») ; sinon « Annuler ». */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Contenu entre la description et les boutons (champ motif, erreur). */
  children?: ReactNode;
}

/**
 * Confirmation (09 §9.1, §19 D et E) : le focus initial n'est **jamais** sur l'action
 * destructrice (« Annuler » par défaut), Échap annule, un clic sur le voile ne ferme pas.
 * « Annuler » et l'action sont séparés : chacun à une extrémité de la ligne.
 */
export function AlertDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = "danger",
  onConfirm,
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  initialFocusRef,
  children,
}: AlertDialogProps) {
  const { t } = useTranslation();
  const container = useSpaceContainer();
  const [innerOpen, setInnerOpen] = useState(defaultOpen ?? false);
  const [pending, setPending] = useState(false);
  const isOpen = open ?? innerOpen;
  const setOpen = (next: boolean) => {
    if (pending) return;
    setInnerOpen(next);
    onOpenChange?.(next);
  };

  const confirm = async () => {
    setPending(true);
    try {
      await onConfirm();
      setPending(false);
      setInnerOpen(false);
      onOpenChange?.(false);
    } catch {
      setPending(false);
    }
  };

  return (
    <RadixAlertDialog.Root open={isOpen} onOpenChange={setOpen}>
      {trigger && <RadixAlertDialog.Trigger asChild>{trigger}</RadixAlertDialog.Trigger>}
      <RadixAlertDialog.Portal container={container}>
        <RadixAlertDialog.Overlay className={OVERLAY} />
        <RadixAlertDialog.Content
          onOpenAutoFocus={(event) => {
            if (!initialFocusRef?.current) return;
            event.preventDefault();
            initialFocusRef.current.focus();
          }}
          className={cn(
            RAISED_SURFACE,
            "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md flex-col gap-5 overflow-y-auto rounded-xl p-5 sm:p-6",
            "data-[state=closed]:animate-dialog-out data-[state=open]:animate-dialog-in",
          )}
        >
          <div className="flex flex-col gap-1.5">
            <RadixAlertDialog.Title className="text-lg font-semibold text-text">
              {title}
            </RadixAlertDialog.Title>
            <RadixAlertDialog.Description className="text-sm text-text-secondary">
              {description}
            </RadixAlertDialog.Description>
          </div>
          {children}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <RadixAlertDialog.Cancel asChild>
              <Button variant="outline" disabled={pending}>
                {cancelLabel ?? t("overlay.cancel")}
              </Button>
            </RadixAlertDialog.Cancel>
            <Button
              variant={tone === "danger" ? "danger" : "primary"}
              loading={pending}
              onClick={() => void confirm()}
            >
              {confirmLabel}
            </Button>
          </div>
        </RadixAlertDialog.Content>
      </RadixAlertDialog.Portal>
    </RadixAlertDialog.Root>
  );
}
