import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { cn } from "@/shared/lib/cn";

import { CARD_SURFACE } from "./Card";
import { Checkbox } from "./Checkbox";
import { Skeleton } from "./Skeleton";
import { SortButton } from "./SortButton";
import type { DataTableColumn, DataTableSort, RowAction, RowId } from "./tableModel";

export interface DataTableCardsProps<T> {
  caption: string;
  hideCaption: boolean;
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowId: (row: T) => RowId;
  getRowLabel: (row: T) => string;
  sort?: DataTableSort | null;
  onSort?: (column: string) => void;
  selectable: boolean;
  selected: ReadonlySet<RowId>;
  pageState: "none" | "some" | "all";
  onToggleAll: () => void;
  onToggleRow: (id: RowId) => void;
  rowAction?: (row: T) => RowAction;
  loading: boolean;
  skeletonRows: number;
  emptyContent: ReactNode;
}

/**
 * Vue « cartes » du `DataTable` sur téléphone (09 §9.1) : une carte par ligne, titre = colonne
 * principale, autres colonnes en paires libellé / valeur (`<dl>`). Tri par une barre de
 * boutons, sélection par une case dans chaque carte et « Tout sélectionner ».
 */
export function DataTableCards<T>({
  caption,
  hideCaption,
  columns,
  rows,
  getRowId,
  getRowLabel,
  sort,
  onSort,
  selectable,
  selected,
  pageState,
  onToggleAll,
  onToggleRow,
  rowAction,
  loading,
  skeletonRows,
  emptyContent,
}: DataTableCardsProps<T>) {
  const { t } = useTranslation();
  const primary = columns.find((column) => column.primary) ?? columns[0];
  const details = columns.filter((column) => column !== primary);
  const sortable = onSort ? columns.filter((column) => column.sortable) : [];
  return (
    <div className="flex flex-col gap-3">
      {!hideCaption && <p className="text-base font-semibold text-text">{caption}</p>}
      {sortable.length > 0 && (
        <div
          role="group"
          aria-label={t("table.sortBy")}
          className="flex flex-wrap items-center gap-2"
        >
          <span aria-hidden="true" className="text-sm text-text-secondary">
            {t("table.sortBy")}
          </span>
          {sortable.map((column) => (
            <SortButton
              key={column.id}
              appearance="pill"
              label={column.header}
              direction={sort?.column === column.id ? sort.direction : undefined}
              onClick={() => onSort?.(column.id)}
            />
          ))}
        </div>
      )}
      {selectable && rows.length > 0 && !loading && (
        <Checkbox
          label={t("table.selectAll")}
          checked={pageState === "all"}
          indeterminate={pageState === "some"}
          onChange={onToggleAll}
        />
      )}
      {loading ? (
        <ul aria-hidden="true" className="flex flex-col gap-3">
          {Array.from({ length: skeletonRows }, (_, index) => (
            <li key={index} className={cn(CARD_SURFACE, "flex flex-col gap-3 p-4")}>
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="w-1/2" />
              <Skeleton className="w-1/3" />
            </li>
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <div className={cn(CARD_SURFACE, "p-6 text-center text-sm text-text-secondary")}>
          {emptyContent}
        </div>
      ) : (
        <ul aria-label={caption} className="flex flex-col gap-3">
          {rows.map((row) => {
            const id = getRowId(row);
            const action = rowAction?.(row);
            const isSelected = selected.has(id);
            return (
              <li
                key={id}
                data-selected={isSelected || undefined}
                className={cn(
                  CARD_SURFACE,
                  "relative flex flex-col gap-3 p-4",
                  // Carte entière cliquable par le lien étiré : les éléments interactifs du
                  // contenu (case, liens d'une cellule) restent au-dessus de lui. La case est levée
                  // avec son conteneur, sinon son fond passerait sur sa propre coche.
                  "[&_:is(a,button,label,span:has(>input)):not([data-row-link])]:relative [&_:is(a,button,label,span:has(>input)):not([data-row-link])]:z-10",
                  isSelected &&
                    "border-primary bg-primary-soft in-data-[space=admin]:border-border-strong in-data-[space=admin]:bg-surface-sunken",
                )}
              >
                <div className="flex items-start gap-3">
                  {selectable && (
                    <Checkbox
                      label={
                        <span className="sr-only">
                          {t("table.selectRow", { name: getRowLabel(row) })}
                        </span>
                      }
                      checked={isSelected}
                      onChange={() => onToggleRow(id)}
                    />
                  )}
                  {primary && (
                    <div className="min-w-0 flex-1 text-base font-semibold text-text">
                      {primary.cell(row)}
                    </div>
                  )}
                </div>
                {details.length > 0 && (
                  <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
                    {details.map((column) => (
                      <div key={column.id} className="contents">
                        <dt className="text-text-secondary">{column.header}</dt>
                        <dd
                          className={cn(
                            "min-w-0 text-text",
                            column.align === "end" && "text-end tabular-nums",
                          )}
                        >
                          {column.cell(row)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {action && (
                  <Link
                    to={action.to}
                    data-row-link=""
                    className={cn(
                      "self-start text-sm font-medium text-primary underline-offset-4 hover:underline",
                      // Lien étiré sur toute la carte ; l'anneau de focus entoure la carte.
                      "after:absolute after:inset-0 after:rounded-2xl after:content-['']",
                      "focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring",
                    )}
                  >
                    {action.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
