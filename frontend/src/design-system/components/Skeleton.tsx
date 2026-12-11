import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/shared/lib/cn";

const skeletonVariants = cva(
  [
    "relative block overflow-hidden bg-surface-sunken animate-appear",
    // Reflet qui traverse la forme, 1,4 s en boucle (09 §7.3).
    "after:absolute after:inset-0 after:animate-shimmer after:bg-linear-to-r after:from-transparent after:via-surface/70 after:to-transparent",
    // Sans reflet avec « réduire les animations » (10 §4) et dans l'admin (09 §20, §22).
    "motion-reduce:after:hidden in-data-[space=admin]:after:hidden",
  ],
  {
    variants: {
      shape: {
        line: "h-4 w-full rounded-md",
        block: "rounded-xl",
        circle: "rounded-full",
      },
    },
    defaultVariants: { shape: "line" },
  },
);

export interface SkeletonProps extends VariantProps<typeof skeletonVariants> {
  /** Dimensions de la forme finale (`h-40 w-full`, `size-16`…) et coins identiques au contenu. */
  className?: string;
}

/**
 * Forme grise qui annonce un contenu en cours de chargement (10 §4). Purement visuelle : la zone
 * qui contient les squelettes porte `aria-busy="true"` et le texte masqué « Chargement… »
 * (composant `LoadingState`, phase 4). Elle apparaît après 150 ms, pour ne pas clignoter quand
 * la réponse est rapide.
 */
export function Skeleton({ shape, className }: SkeletonProps) {
  return <span aria-hidden="true" className={cn(skeletonVariants({ shape }), className)} />;
}
