import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import { FieldMessages } from "./FieldMessages";
import { describedBy, useFieldIds } from "./useFieldIds";

export interface SwitchProps extends Omit<ComponentProps<"input">, "type" | "size" | "role"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
}

/**
 * Interrupteur (09 §9.1) : réglage appliqué immédiatement (boutique ouverte, notification).
 * Case à cocher native au rôle `switch` : Espace bascule, lu « interrupteur, activé ». Le
 * curseur va vers la fin de la ligne quand il est activé (vers la gauche en arabe).
 */
export function Switch({
  label,
  hint,
  error,
  id,
  className,
  "aria-describedby": extraDescribedBy,
  ...props
}: SwitchProps) {
  const ids = useFieldIds(id);
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-center justify-between gap-4 has-disabled:opacity-60 [&:has(:disabled)_label]:cursor-not-allowed">
        <label htmlFor={ids.id} className="cursor-pointer text-sm text-text">
          {label}
        </label>
        <span className="relative inline-flex h-6 w-11 shrink-0">
          <input
            {...props}
            id={ids.id}
            type="checkbox"
            role="switch"
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(
              hint && ids.hintId,
              error && ids.errorId,
              extraDescribedBy,
            )}
            className={cn(
              "peer absolute inset-0 cursor-pointer appearance-none rounded-full bg-border-input",
              "transition-colors duration-(--duration-fast) ease-standard",
              "checked:bg-primary aria-invalid:outline-2 aria-invalid:outline-danger",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "disabled:cursor-not-allowed",
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute start-0.5 top-0.5 size-5 rounded-full bg-surface shadow-sm",
              "transition-transform duration-(--duration-fast) ease-standard motion-reduce:transition-none",
              "peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5",
            )}
          />
        </span>
      </div>
      <FieldMessages ids={ids} hint={hint} error={error} />
    </div>
  );
}
