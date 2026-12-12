import { cn } from "@/shared/lib/cn";

import { CARD_SURFACE } from "./Card";
import { Skeleton } from "./Skeleton";

/** Largeurs variées, mais fixes d'un rendu à l'autre (pas de hasard). */
const CELL_WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-1/3", "w-3/5"] as const;

export interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

/**
 * Squelette d'un tableau (10 §4) : en-tête et lignes à la hauteur des lignes réelles (40 px en
 * Registre, 09 §18.1). `DataTable` a ses propres lignes de chargement ; ce squelette sert aux
 * pages qui n'ont pas encore leurs colonnes.
 */
export function TableSkeleton({ rows = 5, columns = 4, className }: TableSkeletonProps) {
  const cells = Array.from({ length: columns }, (_, index) => index);
  return (
    <div aria-hidden="true" className={cn(CARD_SURFACE, "overflow-hidden", className)}>
      <div className="flex gap-4 border-b border-border-strong bg-surface-sunken px-4 py-3">
        {cells.map((cell) => (
          <Skeleton key={cell} className="h-3 w-1/2 flex-1 bg-border" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div
          key={row}
          className="flex h-14 items-center gap-4 border-b border-border px-4 last:border-b-0 in-data-[space=admin]:h-10"
        >
          {cells.map((cell) => (
            <div key={cell} className="flex-1">
              <Skeleton className={CELL_WIDTHS[(row + cell) % CELL_WIDTHS.length]} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
