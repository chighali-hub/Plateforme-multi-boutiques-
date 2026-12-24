import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";

export interface StepperStep {
  label: ReactNode;
  description?: ReactNode;
}

export interface StepperProps {
  steps: readonly StepperStep[];
  /** Étape en cours, à partir de 0. */
  current: number;
  className?: string;
}

/**
 * Indicateur d'étapes (09 §9.1, inscription en 3 étapes, 03 §3) : liste ordonnée, étape en cours
 * marquée `aria-current="step"`, étapes terminées cochées et annoncées « terminée ». Sur
 * téléphone, seule l'étape en cours est écrite (« Étape 2 sur 3 : Votre boutique »).
 */
export function Stepper({ steps, current, className }: StepperProps) {
  const { t } = useTranslation();
  const total = steps.length;
  return (
    <nav aria-label={t("stepper.label")} className={cn("flex flex-col gap-3", className)}>
      <p className="text-sm font-medium text-text-secondary sm:sr-only">
        {t("stepper.progress", { current: Math.min(current + 1, total), total })}
      </p>
      <ol className="flex items-center gap-2">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li
              key={index}
              aria-current={active ? "step" : undefined}
              className={cn("flex min-w-0 items-center gap-2", index < total - 1 && "flex-1")}
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold tabular-nums",
                  "transition-colors duration-(--duration-normal) ease-standard",
                  done && "border-primary bg-primary text-primary-fg",
                  active && "border-primary bg-primary-soft text-primary",
                  !done && !active && "border-border-input bg-surface text-muted",
                )}
              >
                {done ? <Check aria-hidden="true" className="size-4" /> : index + 1}
              </span>
              <span
                className={cn(
                  "min-w-0 flex-col",
                  active ? "flex" : "sr-only sm:not-sr-only sm:flex",
                )}
              >
                <span
                  className={cn(
                    "truncate text-sm font-medium",
                    active || done ? "text-text" : "text-muted",
                  )}
                >
                  {step.label}
                  {(done || active) && (
                    <span className="sr-only">
                      {" "}
                      ({done ? t("stepper.done") : t("stepper.current")})
                    </span>
                  )}
                </span>
                {step.description && (
                  <span className="hidden truncate text-xs text-muted lg:block">
                    {step.description}
                  </span>
                )}
              </span>
              {index < total - 1 && (
                <span
                  aria-hidden="true"
                  className={cn("h-px min-w-4 flex-1", done ? "bg-primary" : "bg-border")}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
