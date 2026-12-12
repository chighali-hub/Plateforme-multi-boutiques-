/**
 * Modèle commun du `DataTable` (tableau sur ordinateur, cartes sur téléphone) : colonnes, tri
 * et sélection. Sans dépendance : 09 n'impose aucune bibliothèque de tableau.
 */
import type { ReactNode } from "react";

export type RowId = string | number;

export interface DataTableColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Colonne triable : en-tête cliquable, `aria-sort` sur la colonne triée. */
  sortable?: boolean;
  /** `end` : montants et nombres, alignés en fin, chiffres tabulaires (09 §18.1). */
  align?: "start" | "end";
  /** Colonne principale : en-tête de ligne (`<th scope="row">`) et titre de la carte sur téléphone. */
  primary?: boolean;
  /** Classes de la cellule (largeur…). */
  className?: string;
}

export type SortDirection = "asc" | "desc";

export interface DataTableSort {
  column: string;
  direction: SortDirection;
}

/** Action textuelle d'une ligne (« Ouvrir la fiche de TechShop », 09 §18.1, §23). */
export interface RowAction {
  to: string;
  label: ReactNode;
}

/** Clic sur un en-tête : croissant d'abord, puis bascule. */
export function nextSort(current: DataTableSort | null | undefined, column: string): DataTableSort {
  if (current?.column === column) {
    return { column, direction: current.direction === "asc" ? "desc" : "asc" };
  }
  return { column, direction: "asc" };
}

export function ariaSort(
  current: DataTableSort | null | undefined,
  column: string,
): "ascending" | "descending" | undefined {
  if (current?.column !== column) return undefined;
  return current.direction === "asc" ? "ascending" : "descending";
}

/** État de « tout sélectionner » pour les lignes affichées. */
export function pageSelection(
  ids: readonly RowId[],
  selected: ReadonlySet<RowId>,
): "none" | "some" | "all" {
  const count = ids.filter((id) => selected.has(id)).length;
  if (count === 0) return "none";
  return count === ids.length ? "all" : "some";
}

/** « Tout sélectionner » : coche toutes les lignes affichées, ou les décoche si elles le sont. */
export function toggleAll(ids: readonly RowId[], selected: ReadonlySet<RowId>): Set<RowId> {
  const next = new Set(selected);
  const allSelected = pageSelection(ids, selected) === "all";
  for (const id of ids) {
    if (allSelected) next.delete(id);
    else next.add(id);
  }
  return next;
}

export function toggleOne(id: RowId, selected: ReadonlySet<RowId>): Set<RowId> {
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** Un clic sur un élément interactif de la ligne ne doit pas ouvrir la fiche. */
export function isInteractiveTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest("a, button, input, label, select, textarea, [role=checkbox]") !== null
  );
}
