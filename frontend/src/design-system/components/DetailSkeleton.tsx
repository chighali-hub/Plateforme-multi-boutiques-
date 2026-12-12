import { cn } from "@/shared/lib/cn";

import { CARD_SURFACE } from "./Card";
import { Skeleton } from "./Skeleton";

const VALUE_WIDTHS = ["w-1/2", "w-2/3", "w-1/3", "w-3/5", "w-2/5"] as const;

export interface DetailSkeletonProps {
  /** Avec une image carrée (fiche produit) ou sans (fiche boutique de l'admin). */
  withImage?: boolean;
  /** Nombre de paires libellé / valeur. */
  lines?: number;
  className?: string;
}

/** Squelette d'une fiche (10 §4) : identité, titre et paires libellé / valeur. */
export function DetailSkeleton({ withImage = true, lines = 5, className }: DetailSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid gap-6",
        withImage && "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
        className,
      )}
    >
      {withImage ? <Skeleton shape="block" className="aspect-square w-full rounded-2xl" /> : null}
      <div className={cn(CARD_SURFACE, "flex flex-col gap-5 p-5")}>
        <div className="flex items-center gap-3">
          <Skeleton shape="circle" className="size-12" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          {Array.from({ length: lines }, (_, line) => (
            <div key={line} className="flex items-center gap-4">
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className={cn("h-3", VALUE_WIDTHS[line % VALUE_WIDTHS.length])} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
