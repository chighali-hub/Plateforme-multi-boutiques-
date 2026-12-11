import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { formatNumber } from "@/shared/lib/format";

import { Button } from "./Button";

export interface SelectionBarProps {
  count: number;
  /** Boutons d'actions groupées (« Publier », « Supprimer »…). */
  actions?: ReactNode;
  onClear: () => void;
}

/**
 * Barre d'actions groupées du `DataTable` : nombre de lignes sélectionnées, actions,
 * « Tout désélectionner ». Le nombre est annoncé par une zone `aria-live` présente en
 * permanence : une zone insérée au moment du changement n'est pas toujours lue.
 */
export function SelectionBar({ count, actions, onClear }: SelectionBarProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const text = t("table.selected", { count, formatted: formatNumber(count, language) });
  return (
    <>
      <p aria-live="polite" className="sr-only">
        {count > 0 ? text : ""}
      </p>
      {count > 0 && (
        <div
          role="toolbar"
          aria-label={t("table.bulkActions")}
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface-sunken px-3 py-2",
            // Apparition en fondu dans Oasis ; aucune animation d'entrée dans l'admin (09 §22).
            "animate-fade-in in-data-[space=admin]:animate-none",
          )}
        >
          <span aria-hidden="true" className="text-sm font-semibold text-text">
            {text}
          </span>
          <div className="flex flex-1 flex-wrap items-center gap-2">{actions}</div>
          <Button variant="ghost" size="sm" onClick={onClear}>
            <X aria-hidden="true" />
            {t("table.clearSelection")}
          </Button>
        </div>
      )}
    </>
  );
}
