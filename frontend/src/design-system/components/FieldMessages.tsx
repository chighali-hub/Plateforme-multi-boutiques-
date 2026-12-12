import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import type { FieldIds } from "./useFieldIds";

/**
 * Aide, erreur et compteur sous un champ. L'erreur a une icône et un texte (09 §20), sous le
 * champ (09 §19, motif F) ; ses identifiants sont dans l'`aria-describedby` du contrôle.
 */
export function FieldMessages({
  ids,
  hint,
  error,
  counter,
  className,
}: {
  ids: FieldIds;
  hint?: ReactNode;
  error?: ReactNode;
  counter?: ReactNode;
  className?: string;
}) {
  if (!hint && !error && counter === undefined) return null;
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {(hint || counter !== undefined) && (
        <div className="flex items-start gap-3">
          {hint && (
            <p id={ids.hintId} className="text-sm text-muted">
              {hint}
            </p>
          )}
          {counter !== undefined && (
            <p id={ids.counterId} className="ms-auto shrink-0 text-xs text-muted tabular-nums">
              {counter}
            </p>
          )}
        </div>
      )}
      {error && (
        <p id={ids.errorId} className="flex items-start gap-1.5 text-sm text-danger">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
