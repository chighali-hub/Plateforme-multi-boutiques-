import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";

import type { SortDirection } from "./tableModel";

export interface SortButtonProps {
  label: string;
  /** Sens du tri si la colonne est triée. */
  direction?: SortDirection;
  onClick: () => void;
  /** `pill` : bouton isolé de la barre de tri des cartes (téléphone). */
  appearance?: "header" | "pill";
  align?: "start" | "end";
}

/**
 * Bouton de tri d'une colonne. Dans un en-tête, l'état est porté par `aria-sort` sur le `<th>`
 * (lu par les lecteurs d'écran) ; dans la barre des cartes, par `aria-pressed` et le sens écrit.
 */
export function SortButton({
  label,
  direction,
  onClick,
  appearance = "header",
  align = "start",
}: SortButtonProps) {
  const { t } = useTranslation();
  const Icon = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ChevronsUpDown;
  const pill = appearance === "pill";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pill ? direction !== undefined : undefined}
      className={cn(
        "inline-flex items-center gap-1 rounded-sm font-semibold",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        align === "end" && "flex-row-reverse",
        pill
          ? "h-9 rounded-full border border-border-input bg-surface px-3 text-sm text-text aria-pressed:border-primary aria-pressed:text-primary"
          : "-mx-1 px-1 hover:text-text",
      )}
    >
      {label}
      <Icon
        aria-hidden="true"
        className={cn("size-3.5 shrink-0", direction === undefined && "opacity-60")}
      />
      {pill && direction && (
        <>
          {" "}
          <span className="sr-only">
            ({t(direction === "asc" ? "table.ascending" : "table.descending")})
          </span>
        </>
      )}
    </button>
  );
}
