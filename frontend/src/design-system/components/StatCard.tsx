import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { type Language, useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { formatMoney, formatNumber } from "@/shared/lib/format";

import { DIRECTIONAL_ICON } from "./buttonVariants";
import { CARD_SURFACE } from "./Card";

/** Montée du chiffre au premier affichage (09 §7.3) : 600 ms, en décélération. */
export const COUNT_UP_MS = 600;

export interface StatCardProps {
  label: ReactNode;
  value: number;
  /** `money` : « 125 000 MRU » ; `number` (par défaut) : « 280 ». */
  format?: "number" | "money";
  /** Valeur du mois précédent : affiche la variation (flèche et pourcentage). */
  previous?: number;
  /** Valeurs récentes (par jour), dessinées en petite courbe de tendance. */
  trend?: readonly number[];
  /** Carte entière cliquable vers la liste filtrée (09 §20). */
  to?: string;
  /** Avertissement (09 §20) : le chiffre passe en `warning` quand il est supérieur à 0. */
  warnWhenPositive?: boolean;
  className?: string;
}

function formatValue(value: number, format: StatCardProps["format"], language: Language): string {
  return format === "money"
    ? formatMoney(Math.round(value), language)
    : formatNumber(Math.round(value), language);
}

/** Décélération proche de `--ease-enter` (forte au départ, très douce à l'arrivée). */
function easeEnter(progress: number): number {
  return 1 - (1 - progress) ** 4;
}

/**
 * Nombre qui monte de 0 à `target` (Oasis). Aucune animation dans l'espace administrateur
 * (09 §20, §22) ni avec « réduire les animations » : `null` = afficher la valeur finale.
 */
function useCountUp(target: number, root: RefObject<HTMLElement | null>): number | null {
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    const node = root.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!node || reduce || node.closest('[data-space="admin"]')) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now: number) {
      const progress = Math.min(1, (now - start) / COUNT_UP_MS);
      setShown(progress < 1 ? target * easeEnter(progress) : null);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, root]);
  return shown;
}

/** Courbe de tendance : polyligne dans un cadre de 100 × 32, décorative. */
function Sparkline({ values }: { values: readonly number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 30 - ((value - min) / range) * 28;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  return (
    // Le temps s'écoule de gauche à droite dans les deux langues, comme sur un graphique.
    <svg
      aria-hidden="true"
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className="h-8 w-24 shrink-0 text-primary"
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Variation({ value, previous }: { value: number; previous: number }) {
  const { t } = useTranslation();
  const language = useLanguage();
  if (previous === 0) return null;
  const ratio = (value - previous) / Math.abs(previous);
  const percent = formatNumber(ratio, language, {
    style: "percent",
    signDisplay: "exceptZero",
    maximumFractionDigits: 0,
  });
  const Icon = ratio > 0 ? TrendingUp : ratio < 0 ? TrendingDown : Minus;
  return (
    <p
      data-trend={ratio > 0 ? "up" : ratio < 0 ? "down" : "flat"}
      className={cn(
        "flex items-center gap-1 text-xs font-medium",
        ratio > 0 ? "text-success" : ratio < 0 ? "text-danger" : "text-text-secondary",
      )}
    >
      <Icon aria-hidden="true" className={cn("size-4", DIRECTIONAL_ICON)} />
      <span dir="ltr" className="tabular-nums">
        {percent}
      </span>{" "}
      <span className="text-text-secondary">{t("card.previousMonth")}</span>
    </p>
  );
}

/**
 * Chiffre clé d'un tableau de bord (09 §9.2, §20) : libellé, valeur en grand (chiffres
 * tabulaires, montée animée dans Oasis), variation par rapport au mois précédent et petite
 * courbe de tendance. Avec `to`, toute la carte est un lien vers la liste filtrée.
 * La valeur animée est masquée aux lecteurs d'écran, qui lisent directement la valeur finale.
 */
export function StatCard({
  label,
  value,
  format = "number",
  previous,
  trend,
  to,
  warnWhenPositive = false,
  className,
}: StatCardProps) {
  const language = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const shown = useCountUp(value, root);
  const finalText = formatValue(value, format, language);
  const content = (
    <>
      <p className="text-sm text-text-secondary">{label}</p>
      <div className="flex items-end justify-between gap-3">
        <p
          className={cn(
            "text-3xl font-bold tabular-nums in-data-[space=admin]:text-xl in-data-[space=admin]:font-semibold",
            warnWhenPositive && value > 0 ? "text-warning" : "text-text",
          )}
        >
          <span aria-hidden="true" dir="ltr">
            {shown === null ? finalText : formatValue(shown, format, language)}
          </span>
          <span className="sr-only">{finalText}</span>
        </p>
        {trend && <Sparkline values={trend} />}
      </div>
      {previous !== undefined && <Variation value={value} previous={previous} />}
    </>
  );
  const surface = cn(
    CARD_SURFACE,
    "flex flex-col gap-2 p-5 in-data-[space=admin]:p-4",
    to &&
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    className,
  );
  return (
    <div ref={root} className="contents">
      {to ? (
        <Link to={to} className={surface}>
          {content}
        </Link>
      ) : (
        <div className={surface}>{content}</div>
      )}
    </div>
  );
}
