import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import { FieldMessages } from "./FieldMessages";
import { RequiredMark } from "./RequiredMark";
import type { FieldIds } from "./useFieldIds";

/** Textes communs à tous les champs. */
export interface FieldTextProps {
  /** Libellé, toujours visible au-dessus du champ (jamais un texte indicatif, 09 §19). */
  label: ReactNode;
  /** Aide sous le champ. */
  hint?: ReactNode;
  /** Message d'erreur (texte traduit) : contour rouge, icône, `aria-invalid`. */
  error?: ReactNode;
  required?: boolean;
}

/**
 * Enveloppe d'un champ : libellé, contrôle, aide, erreur, compteur. Un groupe de contrôles (code
 * à 6 cases, boutons radio) est un `fieldset` titré par sa `legend`.
 */
export function Field({
  ids,
  label,
  hint,
  error,
  required,
  counter,
  as = "div",
  fieldsetProps,
  className,
  children,
}: FieldTextProps & {
  ids: FieldIds;
  counter?: ReactNode;
  as?: "div" | "fieldset";
  /** Attributs du `fieldset` (ref, `disabled`, `aria-describedby`). */
  fieldsetProps?: ComponentProps<"fieldset">;
  className?: string;
  children: ReactNode;
}) {
  const title = (
    <>
      {label}
      {required && <RequiredMark />}
    </>
  );
  const messages = <FieldMessages ids={ids} hint={hint} error={error} counter={counter} />;
  if (as === "fieldset") {
    return (
      <fieldset {...fieldsetProps} className={cn("flex min-w-0 flex-col gap-1.5", className)}>
        <legend id={ids.labelId} className="mb-1.5 text-sm font-medium text-text">
          {title}
        </legend>
        {children}
        {messages}
      </fieldset>
    );
  }
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label id={ids.labelId} htmlFor={ids.id} className="text-sm font-medium text-text">
        {title}
      </label>
      {children}
      {messages}
    </div>
  );
}
