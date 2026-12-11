import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import { Field, type FieldTextProps } from "./Field";
import { FIELD_CONTROL, FIELD_FRAME, FIELD_HEIGHT } from "./fieldStyles";
import { useCharacterCount } from "./useCharacterCount";
import { describedBy, useFieldIds } from "./useFieldIds";

export interface InputProps extends Omit<ComponentProps<"input">, "size">, FieldTextProps {
  /** Élément placé au début du cadre (indicatif « +222 », icône). */
  startAddon?: ReactNode;
  /** Élément placé à la fin du cadre (« MRU », bouton). */
  endAddon?: ReactNode;
  /** Sens du cadre : `ltr` pour un numéro ou un montant, isolé du texte arabe (09 §6). */
  frameDir?: "ltr";
  /** Affiche le compteur « 12 / 80 » (avec `maxLength`). */
  showCount?: boolean;
  /** Classes de l'enveloppe (libellé, cadre, messages). */
  className?: string;
  /** Classes de l'élément `<input>`. */
  inputClassName?: string;
}

/**
 * Champ de saisie d'une ligne (09 §9.1, §19 F) : libellé au-dessus, aide et erreur dessous,
 * reliés au champ par `aria-describedby` ; `aria-invalid` quand une erreur est affichée.
 * Élément natif : `name`, `value`/`onChange`, `required`, `disabled` et la ref fonctionnent
 * comme sur un `<input>`.
 */
export function Input({
  label,
  hint,
  error,
  required,
  id,
  startAddon,
  endAddon,
  frameDir,
  showCount = false,
  className,
  inputClassName,
  value,
  defaultValue,
  maxLength,
  onChange,
  "aria-describedby": extraDescribedBy,
  ...props
}: InputProps) {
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
      <div dir={frameDir} className={cn(FIELD_FRAME, FIELD_HEIGHT)}>
        {startAddon}
        <input
          {...props}
          id={ids.id}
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
          className={cn(FIELD_CONTROL, "h-full", inputClassName)}
        />
        {endAddon}
      </div>
    </Field>
  );
}
