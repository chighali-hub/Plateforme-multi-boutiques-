import { cn } from "@/shared/lib/cn";

import { CARD_SURFACE } from "./Card";
import { Skeleton } from "./Skeleton";

export interface DashboardSkeletonProps {
  /** Nombre de chiffres clés (`StatCard`). */
  stats?: number;
  className?: string;
}

/**
 * Squelette d'un tableau de bord (10 §4, mise en page de 09 §9.3) : chiffres clés, zone
 * principale (graphique ou tableau) et carte latérale.
 */
export function DashboardSkeleton({ stats = 4, className }: DashboardSkeletonProps) {
  return (
    <div aria-hidden="true" className={cn("flex flex-col gap-6", className)}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: stats }, (_, index) => (
          <div key={index} className={cn(CARD_SURFACE, "flex flex-col gap-3 p-5")}>
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className={cn(CARD_SURFACE, "flex flex-col gap-4 p-5")}>
          <Skeleton className="h-4 w-1/3" />
          <Skeleton shape="block" className="h-56 w-full" />
        </div>
        <div className={cn(CARD_SURFACE, "flex flex-col gap-4 p-5")}>
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-2 w-full" />
          <Skeleton shape="block" className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}
