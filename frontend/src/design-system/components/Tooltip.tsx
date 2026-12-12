import * as RadixTooltip from "@radix-ui/react-tooltip";
import type { ReactElement } from "react";

import { cn } from "@/shared/lib/cn";

import { FLOATING } from "./overlayStyles";
import { useSpaceContainer } from "./spaceContainer";

export interface TooltipProps {
  /** Texte de l'infobulle : un **complément**, jamais la seule source d'une information (09 §20). */
  content: string;
  /** Élément déjà nommé (bouton avec `aria-label`, lien) : l'infobulle s'y attache. */
  children: ReactElement;
  side?: "top" | "bottom" | "left" | "right";
}

/**
 * Infobulle (09 §8, §20) : au survol et au focus clavier, fermée par Échap ; reliée au bouton par
 * `aria-describedby`. Absente au toucher : elle ne doit jamais porter seule une information
 * essentielle (le bouton a déjà son nom accessible).
 */
export function Tooltip({ content, children, side = "top" }: TooltipProps) {
  const container = useSpaceContainer();
  return (
    <RadixTooltip.Provider delayDuration={400} skipDelayDuration={200}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal container={container}>
          <RadixTooltip.Content
            side={side}
            sideOffset={6}
            collisionPadding={8}
            className={cn(
              FLOATING,
              "max-w-64 rounded-md bg-text px-2.5 py-1.5 text-xs font-medium text-bg shadow-md",
            )}
          >
            {content}
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
