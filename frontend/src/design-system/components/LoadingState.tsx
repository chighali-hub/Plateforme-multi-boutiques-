import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";

export interface LoadingStateProps {
  /** Squelette de la forme exacte du contenu attendu (`TableSkeleton`, `CardGridSkeleton`…). */
  children: ReactNode;
  /** Texte lu par les lecteurs d'écran ; « Chargement… » par défaut. */
  label?: string;
  className?: string;
}

/**
 * Premier chargement d'une zone (10 §4) : la zone porte `aria-busy="true"` et le texte masqué
 * « Chargement… » ; le squelette, purement visuel, n'apparaît qu'après 150 ms (`Skeleton`), pour
 * ne pas clignoter quand la réponse est rapide. Jamais de spinner plein écran.
 */
export function LoadingState({ children, label, className }: LoadingStateProps) {
  const { t } = useTranslation();
  return (
    <div aria-busy="true" className={cn("w-full", className)}>
      <span role="status" className="sr-only">
        {label ?? t("feedback.loading")}
      </span>
      {children}
    </div>
  );
}
