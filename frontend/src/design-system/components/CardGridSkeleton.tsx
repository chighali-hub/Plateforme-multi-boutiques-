import { cn } from "@/shared/lib/cn";

import { Skeleton } from "./Skeleton";

export interface CardGridSkeletonProps {
  /** `shop` : cartes de boutique 3:4 (accueil) ; `product` : image carrée, nom et prix. */
  variant?: "shop" | "product";
  count?: number;
  className?: string;
}

/** Squelette d'une grille de cartes (10 §4), dans la même grille que le contenu final. */
export function CardGridSkeleton({
  variant = "shop",
  count = 8,
  className,
}: CardGridSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4", className)}
    >
      {Array.from({ length: count }, (_, index) =>
        variant === "shop" ? (
          <Skeleton key={index} shape="block" className="aspect-3/4 w-full rounded-2xl" />
        ) : (
          <div key={index} className="flex flex-col gap-3">
            <Skeleton shape="block" className="aspect-square w-full rounded-2xl" />
            <Skeleton className="w-4/5" />
            <Skeleton className="h-5 w-1/3" />
          </div>
        ),
      )}
    </div>
  );
}
