import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/cn";

import { Field, type FieldTextProps } from "./Field";
import { FIELD_CONTROL, FIELD_FRAME } from "./fieldStyles";
import { useCharacterCount } from "./useCharacterCount";
import { describedBy, useFieldIds } from "./useFieldIds";

export interface TextareaProps extends ComponentProps<"textarea">, FieldTextProps {
  /** Affiche le compteur « 120 / 500 » (avec `maxLength`) ; actif par défaut. */
  showCount?: boolean;
  className?: string;
  textareaClassName?: string;
}

/**
 * Zone de texte sur plusieurs lignes (09 §9.1) : description d'un produit, adresse. Le compteur
 * de caractères est affiché à la fin de la ligne d'aide quand `maxLength` est donné.
 */
export function Textarea({
  label,
  hint,
  error,
  required,
  id,
  showCount = true,
  className,
  textareaClassName,
  value,
  defaultValue,
  maxLength,
  rows = 4,
  onChange,
  "aria-describedby": extraDescribedBy,
  ...props
}: TextareaProps) {
  const ids = useFieldIds(id);
  const { counter, handleChange } = useCharacterCount({
    value,
    defaultValue,
    maxLength,
    enabled: showCount,
    onChange,
  });
  return (
    <Field
      ids={ids}
      label={label}
      hint={hint}
      error={error}
      required={required}
      counter={counter}
      className={className}
    >
      <div className={cn(FIELD_FRAME, "items-stretch px-3 py-2")}>
        <textarea
          {...props}
          id={ids.id}
          rows={rows}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          required={required}
          onChange={handleChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(
            hint && ids.hintId,
            counter !== undefined && ids.counterId,
            error && ids.errorId,
            extraDescribedBy,
          )}
          className={cn(FIELD_CONTROL, "min-h-20 resize-y", textareaClassName)}
        />
      </div>
    </Field>
  );
}
