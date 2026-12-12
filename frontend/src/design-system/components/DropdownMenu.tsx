import * as RadixMenu from "@radix-ui/react-dropdown-menu";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { directionOf, useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";

import { FLOATING, RAISED_SURFACE } from "./overlayStyles";
import { useSpaceContainer } from "./spaceContainer";

export type DropdownMenuEntry =
  | {
      type?: "item";
      label: string;
      onSelect: () => void;
      icon?: LucideIcon;
      /** Action destructrice : texte en rouge (elle ouvre ensuite une confirmation). */
      tone?: "danger";
      disabled?: boolean;
    }
  | { type: "separator" }
  | { type: "label"; label: string };

export interface DropdownMenuProps {
  /** Bouton qui ouvre le menu (un `Button` nommé, souvent une icône « Plus d'actions »). */
  trigger: ReactNode;
  items: readonly DropdownMenuEntry[];
  align?: "start" | "end";
}

const ITEM = [
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-sm px-2.5 text-base outline-none select-none sm:min-h-9 sm:text-sm",
  "data-highlighted:bg-surface-sunken data-disabled:cursor-not-allowed data-disabled:opacity-50",
  "[&_svg]:size-4 [&_svg]:shrink-0",
].join(" ");

/**
 * Menu d'actions (09 §9.1) sur Radix UI : flèches pour parcourir (en boucle), Entrée ou Espace
 * pour choisir, première lettre pour aller à une action, Échap pour fermer ; le focus revient au
 * bouton. Rendu dans la racine de l'espace.
 */
export function DropdownMenu({ trigger, items, align = "end" }: DropdownMenuProps) {
  const container = useSpaceContainer();
  const language = useLanguage();
  return (
    <RadixMenu.Root dir={directionOf(language)}>
      <RadixMenu.Trigger asChild>{trigger}</RadixMenu.Trigger>
      <RadixMenu.Portal container={container}>
        <RadixMenu.Content
          align={align}
          sideOffset={6}
          collisionPadding={8}
          loop
          className={cn(RAISED_SURFACE, FLOATING, "min-w-48 rounded-lg p-1")}
        >
          {items.map((entry, index) => {
            if (entry.type === "separator") {
              return <RadixMenu.Separator key={index} className="my-1 h-px bg-border" />;
            }
            if (entry.type === "label") {
              return (
                <RadixMenu.Label
                  key={index}
                  className="px-2.5 py-1.5 text-xs font-medium text-muted"
                >
                  {entry.label}
                </RadixMenu.Label>
              );
            }
            const Icon = entry.icon;
            return (
              <RadixMenu.Item
                key={index}
                disabled={entry.disabled}
                onSelect={entry.onSelect}
                className={cn(ITEM, entry.tone === "danger" ? "text-danger" : "text-text")}
              >
                {Icon && <Icon aria-hidden="true" />}
                {entry.label}
              </RadixMenu.Item>
            );
          })}
        </RadixMenu.Content>
      </RadixMenu.Portal>
    </RadixMenu.Root>
  );
}
