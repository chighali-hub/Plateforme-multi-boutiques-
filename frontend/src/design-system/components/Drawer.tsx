import * as RadixDialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import { OverlayCloseButton } from "./OverlayCloseButton";
import { OverlayHeader } from "./OverlayHeader";
import { OVERLAY, RAISED_SURFACE } from "./overlayStyles";
import { useSpaceContainer } from "./spaceContainer";

export interface DrawerProps {
  title: ReactNode;
  description?: ReactNode;
  /** Masque le titre à l'écran (il reste le nom du tiroir pour les lecteurs d'écran). */
  hideTitle?: boolean;
  trigger?: ReactNode;
  footer?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** `md` : 24 rem ; `full` : toute la largeur sur téléphone (menu des dashboards, 09 §4). */
  size?: "md" | "full";
  /** Nom du bouton de fermeture (par défaut « Fermer »). */
  closeLabel?: string;
  className?: string;
  children?: ReactNode;
}

/**
 * Tiroir (09 §9.1 : panier, menu mobile) : fenêtre qui glisse depuis le côté « fin » (à droite
 * en français, à gauche en arabe, 09 §6), avec le ressort « snappy » (09 §7.3) et le fond en
 * fondu. Même comportement que `Dialog` : focus enfermé et rendu, Échap, défilement bloqué.
 */
export function Drawer({
  title,
  description,
  hideTitle = false,
  trigger,
  footer,
  open,
  defaultOpen,
  onOpenChange,
  size = "md",
  closeLabel,
  className,
  children,
}: DrawerProps) {
  const container = useSpaceContainer();
  return (
    <RadixDialog.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <RadixDialog.Portal container={container}>
        <RadixDialog.Overlay className={OVERLAY} />
        <RadixDialog.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          data-side="end"
          className={cn(
            RAISED_SURFACE,
            "fixed inset-y-0 end-0 z-50 flex w-full flex-col border-y-0 border-e-0",
            size === "md" ? "max-w-sm" : "sm:max-w-sm",
            "[--drawer-from:100%] rtl:[--drawer-from:-100%]",
            "data-[state=closed]:animate-drawer-out data-[state=open]:animate-drawer-in",
            className,
          )}
        >
          <div className={cn("p-5", hideTitle && "sr-only")}>
            <OverlayHeader title={title} description={description} />
          </div>
          <div className={cn("min-h-0 flex-1 overflow-y-auto px-5 pb-5", hideTitle && "pt-16")}>
            {children}
          </div>
          {footer && <div className="flex flex-col gap-3 border-t border-border p-5">{footer}</div>}
          <OverlayCloseButton label={closeLabel} />
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
