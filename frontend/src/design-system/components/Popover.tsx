import * as RadixPopover from "@radix-ui/react-popover";
import type { ReactNode } from "react";

import { directionOf, useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";

import { FLOATING, RAISED_SURFACE } from "./overlayStyles";
import { useSpaceContainer } from "./spaceContainer";

export interface PopoverProps {
  /** Bouton qui ouvre le panneau (un `Button`, nommé). */
  trigger: ReactNode;
  /** Nom du panneau pour les lecteurs d'écran (« Filtres »). */
  label: string;
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: ReactNode;
}

/**
 * Panneau flottant (09 §9.1) : contenu interactif attaché à un bouton (filtres, aide détaillée).
 * Échap ou un clic à l'extérieur le ferme et rend le focus au bouton. Il se replace pour rester
 * dans l'écran. Rendu dans la racine de l'espace.
 */
export function Popover({
  trigger,
  label,
  side = "bottom",
  align = "start",
  open,
  onOpenChange,
  className,
  children,
}: PopoverProps) {
  const container = useSpaceContainer();
  const language = useLanguage();
  return (
    <RadixPopover.Root open={open} onOpenChange={onOpenChange}>
      <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>
      <RadixPopover.Portal container={container}>
        <RadixPopover.Content
          aria-label={label}
          dir={directionOf(language)}
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className={cn(
            RAISED_SURFACE,
            FLOATING,
            "w-72 max-w-[calc(100vw-1rem)] rounded-lg p-4 text-sm",
            className,
          )}
        >
          {children}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
