import { cva, type VariantProps } from "class-variance-authority";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";

const spinnerVariants = cva("shrink-0 animate-spin motion-reduce:animate-none", {
  variants: {
    size: { sm: "size-4", md: "size-5", lg: "size-6" },
  },
  defaultVariants: { size: "md" },
});

export interface SpinnerProps extends VariantProps<typeof spinnerVariants> {
  /** Texte annoncé aux lecteurs d'écran ; par défaut « Chargement… ». */
  label?: string;
  /**
   * Indicateur purement visuel (dans un bouton en chargement, par exemple) : rien n'est annoncé,
   * l'élément qui le contient porte déjà l'information (`aria-busy`).
   */
  decorative?: boolean;
  className?: string;
}

/**
 * Indicateur de chargement d'une action (10 §4) : jamais en plein écran, un squelette le remplace
 * pour un premier chargement. Il prend la couleur du texte qui l'entoure (`currentColor`).
 * Avec « réduire les animations », il reste immobile (09 §7.1).
 */
export function Spinner({ size, label, decorative = false, className }: SpinnerProps) {
  const { t } = useTranslation();
  const icon = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn(spinnerVariants({ size }), decorative && className)}
    >
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path
        d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
  if (decorative) return icon;
  return (
    <span role="status" className={cn("inline-flex items-center", className)}>
      {icon}
      <span className="sr-only">{label ?? t("feedback.loading")}</span>
    </span>
  );
}
