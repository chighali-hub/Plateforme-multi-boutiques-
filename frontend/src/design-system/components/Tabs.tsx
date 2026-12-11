import * as RadixTabs from "@radix-ui/react-tabs";
import type { ReactNode } from "react";

import { directionOf, useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";

export interface TabItem {
  value: string;
  label: ReactNode;
  content: ReactNode;
  /** Nombre affiché après le libellé (« Nouvelles 3 »). */
  count?: number;
  disabled?: boolean;
}

export interface TabsProps {
  /** Nom de la liste d'onglets pour les lecteurs d'écran (« Statut des commandes »). */
  label: string;
  tabs: readonly TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

/**
 * Onglets (09 §9.1) sur Radix UI : Tab entre dans la liste puis va au panneau ; flèches
 * gauche/droite pour changer d'onglet (inversées en arabe : la flèche gauche va vers l'onglet
 * suivant), Début/Fin pour le premier et le dernier. Activation au déplacement du focus.
 */
export function Tabs({ label, tabs, value, defaultValue, onValueChange, className }: TabsProps) {
  const language = useLanguage();
  return (
    <RadixTabs.Root
      dir={directionOf(language)}
      value={value}
      defaultValue={defaultValue ?? tabs[0]?.value}
      onValueChange={onValueChange}
      className={cn("flex flex-col gap-4", className)}
    >
      <RadixTabs.List
        aria-label={label}
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {tabs.map((tab) => (
          <RadixTabs.Trigger
            key={tab.value}
            value={tab.value}
            disabled={tab.disabled}
            className={cn(
              "-mb-px inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap text-text-secondary sm:h-10",
              "transition-colors duration-(--duration-normal) ease-standard hover:text-text",
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
              "data-[state=active]:border-primary data-[state=active]:text-primary",
              "data-disabled:cursor-not-allowed data-disabled:opacity-50",
            )}
          >
            {tab.label}
            {tab.count !== undefined && " "}
            {tab.count !== undefined && (
              <span className="rounded-full bg-surface-sunken px-2 py-0.5 text-xs text-text-secondary tabular-nums">
                {tab.count}
              </span>
            )}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {tabs.map((tab) => (
        <RadixTabs.Content
          key={tab.value}
          value={tab.value}
          className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=active]:animate-fade-in"
        >
          {tab.content}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  );
}
