import * as RadixDialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import { OverlayCloseButton } from "./OverlayCloseButton";
import { OverlayHeader } from "./OverlayHeader";
import { OVERLAY, RAISED_SURFACE } from "./overlayStyles";
import { useSpaceContainer } from "./spaceContainer";

export interface DialogProps {
  /** Titre, toujours présent : il nomme la fenêtre pour les lecteurs d'écran. */
  title: ReactNode;
  description?: ReactNode;
  /** Élément qui ouvre la fenêtre (un `Button`) ; absent si la fenêtre est seulement contrôlée. */
  trigger?: ReactNode;
  /** Boutons du bas (`DialogClose` pour « Annuler »). */
  footer?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  size?: "sm" | "md" | "lg";
  className?: string;
  children?: ReactNode;
}

const WIDTHS = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" } as const;

/**
 * Fenêtre (09 §9.1) sur Radix UI : focus enfermé dans la fenêtre puis rendu à l'élément qui l'a
 * ouverte, Échap et clic sur le voile pour fermer, défilement de la page bloqué, titre et
 * description reliés. Fond en fondu (150 ms), fenêtre de 96 % à 100 % (220 ms, 09 §7.3). Rendue
 * dans la racine de l'espace (`SpaceRoot`) : elle garde les jetons Oasis ou Registre.
 */
export function Dialog({
  title,
  description,
  trigger,
  footer,
  open,
  defaultOpen,
  onOpenChange,
  size = "md",
  className,
  children,
}: DialogProps) {
  const container = useSpaceContainer();
  return (
    <RadixDialog.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <RadixDialog.Portal container={container}>
        <RadixDialog.Overlay className={OVERLAY} />
        <RadixDialog.Content
          // Sans description, aucun `aria-describedby` (Radix avertit sinon).
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            RAISED_SURFACE,
            "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] flex-col gap-5 overflow-y-auto rounded-xl p-5 sm:p-6",
            "data-[state=closed]:animate-dialog-out data-[state=open]:animate-dialog-in",
            WIDTHS[size],
            className,
          )}
        >
          <OverlayHeader title={title} description={description} />
          {children}
          {footer && (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{footer}</div>
          )}
          <OverlayCloseButton />
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
