import { cva } from "class-variance-authority";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";

import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { cn } from "@/shared/lib/cn";

import { Checkbox } from "./Checkbox";
import { DataTableCards } from "./DataTableCards";
import { Pagination, type PaginationProps } from "./Pagination";
import { SelectionBar } from "./SelectionBar";
import { Skeleton } from "./Skeleton";
import { SortButton } from "./SortButton";
import { useSpaceContainer } from "./spaceContainer";
import {
  ariaSort,
  type DataTableColumn,
  type DataTableSort,
  isInteractiveTarget,
  nextSort,
  pageSelection,
  type RowAction,
  type RowId,
  toggleAll,
  toggleOne,
} from "./tableModel";

export type { DataTableColumn, DataTableSort, RowAction, RowId } from "./tableModel";

/** Largeur à partir de laquelle le tableau remplace les cartes (`md` de Tailwind). */
export const TABLE_MEDIA_QUERY = "(min-width: 48rem)";

const styles = cva("", {
  variants: {
    part: {
      frame: "overflow-x-auto rounded-xl border border-border bg-surface",
      head: "sticky top-0 z-10 bg-surface-sunken text-start align-middle font-semibold text-text-secondary",
      cell: "align-middle text-text",
      row: "border-b border-border last:border-b-0",
    },
    variant: { default: "", registre: "" },
  },
  compoundVariants: [
    { part: "head", variant: "default", className: "px-4 py-3 text-xs" },
    { part: "cell", variant: "default", className: "px-4 py-3" },
    // Registre (09 §18.1) : en-tête 600 en text-sm, trait fort dessous, cellules 10 × 12 px,
    // lignes de 40 px séparées par un filet, sans lignes alternées.
    {
      part: "head",
      variant: "registre",
      className: "border-b border-border-strong px-3 py-2.5 text-sm",
    },
    { part: "cell", variant: "registre", className: "px-3 py-2.5" },
    { part: "row", variant: "registre", className: "h-10" },
  ],
});

export interface DataTableProps<T> {
  /** Nom du tableau (`<caption>`), lu par les lecteurs d'écran. */
  caption: string;
  /** Légende masquée visuellement quand un titre de page la répète. */
  hideCaption?: boolean;
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowId: (row: T) => RowId;
  /** Nom d'une ligne, pour « Sélectionner TechShop ». */
  getRowLabel: (row: T) => string;
  /** Tri contrôlé : l'API trie (`ordering`), le tableau affiche l'état. */
  sort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort) => void;
  /** Sélection contrôlée ; active les cases quand `onSelectionChange` est donné. */
  selectedIds?: ReadonlySet<RowId>;
  onSelectionChange?: (ids: Set<RowId>) => void;
  /** Boutons de la barre d'actions groupées, pour les identifiants sélectionnés. */
  bulkActions?: (ids: RowId[]) => ReactNode;
  /** Ligne entière cliquable vers la fiche, plus un lien textuel pour le clavier (09 §18.1). */
  rowAction?: (row: T) => RowAction;
  loading?: boolean;
  /** Nombre de lignes de squelette pendant le chargement. */
  skeletonRows?: number;
  /** État vide (illustration de la phase 4 ou texte) ; « Aucune donnée » par défaut. */
  empty?: ReactNode;
  /** `registre` : thème administrateur (09 §18.1) ; par défaut selon l'espace. */
  variant?: "default" | "registre";
  /** Pagination numérotée de l'API (`count`, `next`, `previous`). */
  pagination?: PaginationProps;
  /** Hauteur maximale de la zone qui défile (`max-h-96`) : l'en-tête reste alors fixé. */
  scrollAreaClassName?: string;
  className?: string;
}

/**
 * Tableau de données (09 §9.1, §18.1) : `<table>` natif (légende, `<th scope>`), tri par
 * en-tête (`aria-sort`), sélection par ligne et « tout sélectionner » (état intermédiaire),
 * barre d'actions groupées, ligne cliquable doublée d'un lien textuel, squelettes pendant le
 * chargement (`aria-busy`), état vide et pagination de l'API. Sur téléphone, les lignes
 * deviennent des cartes. Variante « registre » dans l'espace administrateur.
 */
export function DataTable<T>({
  caption,
  hideCaption = false,
  columns,
  rows,
  getRowId,
  getRowLabel,
  sort,
  onSortChange,
  selectedIds,
  onSelectionChange,
  bulkActions,
  rowAction,
  loading = false,
  skeletonRows = 5,
  empty,
  variant,
  pagination,
  scrollAreaClassName,
  className,
}: DataTableProps<T>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const wide = useMediaQuery(TABLE_MEDIA_QUERY);
  const space = useSpaceContainer()?.getAttribute("data-space");
  const tone = variant ?? (space === "admin" ? "registre" : "default");
  const selectable = onSelectionChange !== undefined;
  const selected = selectedIds ?? new Set<RowId>();
  const ids = rows.map(getRowId);
  const pageState = pageSelection(ids, selected);
  const emptyContent = empty ?? t("table.empty");
  const columnCount = columns.length + (selectable ? 1 : 0) + (rowAction ? 1 : 0);

  const onSort = onSortChange
    ? (column: string) => onSortChange(nextSort(sort, column))
    : undefined;
  const onToggleAll = () => onSelectionChange?.(toggleAll(ids, selected));
  const onToggleRow = (id: RowId) => onSelectionChange?.(toggleOne(id, selected));
  const onRowClick = (row: T, target: EventTarget | null) => {
    const action = rowAction?.(row);
    if (action && !isInteractiveTarget(target)) void navigate(action.to);
  };

  const head = (column: DataTableColumn<T>) => (
    <th
      key={column.id}
      scope="col"
      aria-sort={column.sortable ? ariaSort(sort, column.id) : undefined}
      className={cn(
        styles({ part: "head", variant: tone }),
        column.align === "end" && "text-end",
        column.className,
      )}
    >
      {column.sortable && onSort ? (
        <SortButton
          label={column.header}
          align={column.align}
          direction={sort?.column === column.id ? sort.direction : undefined}
          onClick={() => onSort(column.id)}
        />
      ) : (
        column.header
      )}
    </th>
  );

  const body = (): ReactNode => {
    if (loading) {
      return Array.from({ length: skeletonRows }, (_, index) => (
        <tr key={index} aria-hidden="true" className={styles({ part: "row", variant: tone })}>
          {Array.from({ length: columnCount }, (_, cell) => (
            <td key={cell} className={styles({ part: "cell", variant: tone })}>
              <Skeleton className="h-4 w-3/4" />
            </td>
          ))}
        </tr>
      ));
    }
    if (rows.length === 0) {
      return (
        <tr>
          <td colSpan={columnCount} className="px-4 py-10 text-center text-sm text-text-secondary">
            {emptyContent}
          </td>
        </tr>
      );
    }
    return rows.map((row) => {
      const id = getRowId(row);
      const action = rowAction?.(row);
      const isSelected = selected.has(id);
      const cellClass = styles({ part: "cell", variant: tone });
      return (
        <tr
          key={id}
          data-selected={isSelected || undefined}
          onClick={action ? (event) => onRowClick(row, event.target) : undefined}
          className={cn(
            styles({ part: "row", variant: tone }),
            "transition-colors duration-(--duration-fast) hover:bg-surface-sunken",
            action && "cursor-pointer",
            isSelected && "bg-primary-soft in-data-[space=admin]:bg-surface-sunken",
          )}
        >
          {selectable && (
            <td className={cn(cellClass, "w-12")}>
              <Checkbox
                label={
                  <span className="sr-only">
                    {t("table.selectRow", { name: getRowLabel(row) })}
                  </span>
                }
                checked={isSelected}
                onChange={() => onToggleRow(id)}
              />
            </td>
          )}
          {columns.map((column) => {
            const Cell = column.primary ? "th" : "td";
            return (
              <Cell
                key={column.id}
                scope={column.primary ? "row" : undefined}
                className={cn(
                  cellClass,
                  column.primary && "text-start font-semibold",
                  column.align === "end" && "text-end tabular-nums",
                  column.className,
                )}
              >
                {column.cell(row)}
              </Cell>
            );
          })}
          {action && (
            <td className={cn(cellClass, "text-end whitespace-nowrap")}>
              <Link
                to={action.to}
                className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {action.label}
              </Link>
            </td>
          )}
        </tr>
      );
    });
  };

  return (
    <div
      aria-busy={loading || undefined}
      data-variant={tone}
      className={cn("flex flex-col gap-3", className)}
    >
      {selectable && (
        <SelectionBar
          count={selected.size}
          actions={bulkActions?.([...selected])}
          onClear={() => onSelectionChange?.(new Set())}
        />
      )}
      {wide ? (
        <div
          className={cn(
            styles({ part: "frame" }),
            tone === "registre" && "shadow-none",
            scrollAreaClassName && cn("overflow-y-auto", scrollAreaClassName),
          )}
        >
          <table className="w-full border-collapse text-sm">
            <caption
              className={cn(
                hideCaption ? "sr-only" : "px-4 py-3 text-start text-base font-semibold text-text",
              )}
            >
              {caption}
            </caption>
            <thead>
              <tr>
                {selectable && (
                  <th scope="col" className={cn(styles({ part: "head", variant: tone }), "w-12")}>
                    <Checkbox
                      label={<span className="sr-only">{t("table.selectAll")}</span>}
                      checked={pageState === "all"}
                      indeterminate={pageState === "some"}
                      disabled={loading || rows.length === 0}
                      onChange={onToggleAll}
                    />
                  </th>
                )}
                {columns.map(head)}
                {rowAction && (
                  <th scope="col" className={styles({ part: "head", variant: tone })}>
                    <span className="sr-only">{t("table.actions")}</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>{body()}</tbody>
          </table>
        </div>
      ) : (
        <DataTableCards
          caption={caption}
          hideCaption={hideCaption}
          columns={columns}
          rows={rows}
          getRowId={getRowId}
          getRowLabel={getRowLabel}
          sort={sort}
          onSort={onSort}
          selectable={selectable}
          selected={selected}
          pageState={pageState}
          onToggleAll={onToggleAll}
          onToggleRow={onToggleRow}
          rowAction={rowAction}
          loading={loading}
          skeletonRows={skeletonRows}
          emptyContent={emptyContent}
        />
      )}
      {loading && <p className="sr-only">{t("feedback.loading")}</p>}
      {pagination && <Pagination {...pagination} />}
    </div>
  );
}
