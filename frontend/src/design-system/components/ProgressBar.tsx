import { cva } from "class-variance-authority";
import { useId } from "react";

import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { formatPercent } from "@/shared/lib/format";

/** Couleur du remplissage : `primary` par défaut, ou le ton d'un état (`ExpiryCard`). */
export type ProgressTone = "primary" | "success" | "warning" | "danger";

const fillStyles = cva(
  [
    "block h-full w-full appearance-none bg-transparent",
    "[&::-webkit-progress-bar]:bg-transparent",
    "[&::-webkit-progress-value]:rounded-full [&::-moz-progress-bar]:rounded-full",
    "[&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-(--duration-normal)",
  ],
  {
    variants: {
      tone: {
        primary: "[&::-moz-progress-bar]:bg-primary [&::-webkit-progress-value]:bg-primary",
        success: "[&::-moz-progress-bar]:bg-success [&::-webkit-progress-value]:bg-success",
        warning: "[&::-moz-progress-bar]:bg-warning [&::-webkit-progress-value]:bg-warning",
        danger: "[&::-moz-progress-bar]:bg-danger [&::-webkit-progress-value]:bg-danger",
      },
    },
    defaultVariants: { tone: "primary" },
  },
);

export interface ProgressBarProps {
  /** Libellé (« Envoi de l'image ») : toujours donné, masqué visuellement avec `hideLabel`. */
  label: string;
  /** Avancement de 0 à `max` ; absent : progression indéterminée (rechargement en arrière-plan). */
  value?: number;
  max?: number;
  /** Texte affiché à droite du libellé à la place du pourcentage (« 48 / 120 Mo »). */
  valueText?: string;
  /** Libellé lu par les lecteurs d'écran seulement (fine barre en haut d'une zone, 10 §4). */
  hideLabel?: boolean;
  tone?: ProgressTone;
  className?: string;
}

/**
 * Barre de progression (10 §4) : envoi de fichier, rechargement en arrière-plan. Élément natif
 * `<progress>` (rôle, valeurs et libellé lus par les lecteurs d'écran, sans style en ligne).
 * La barre se remplit depuis le début de la ligne : de droite à gauche en arabe. L'avancement
 * est interpolé (pas de saut, 09 §7.3).
 */
export function ProgressBar({
  label,
  value,
  max = 100,
  valueText,
  hideLabel = false,
  tone = "primary",
  className,
}: ProgressBarProps) {
  const language = useLanguage();
  const labelId = useId();
  const determinate = value !== undefined;
  const clamped = determinate ? Math.min(max, Math.max(0, value)) : undefined;
  const shownValue =
    valueText ?? (clamped !== undefined ? formatPercent(clamped / max, language) : undefined);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div
        className={cn("flex items-baseline justify-between gap-3 text-sm", hideLabel && "sr-only")}
      >
        <span id={labelId} className="font-medium text-text">
          {label}
        </span>
        {shownValue !== undefined && (
          <span className="text-text-secondary tabular-nums">{shownValue}</span>
        )}
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-surface-sunken">
        <progress
          aria-labelledby={labelId}
          aria-valuetext={valueText}
          max={max}
          value={clamped}
          data-tone={tone}
          className={fillStyles({ tone })}
        />
        {!determinate && (
          // Progression indéterminée : segment qui glisse du début vers la fin de la ligne (calque
          // en sens gauche-droite, retourné en arabe) ; immobile si « réduire les animations ».
          <span aria-hidden="true" dir="ltr" className="absolute inset-0 rtl:-scale-x-100">
            <span className="absolute inset-y-0 start-0 w-1/3 animate-progress-indeterminate rounded-full bg-primary motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-40" />
          </span>
        )}
      </div>
    </div>
  );
}
