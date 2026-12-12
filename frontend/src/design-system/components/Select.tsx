import * as RadixSelect from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { directionOf, useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";

import { Field, type FieldTextProps } from "./Field";
import { FIELD_FRAME, FIELD_HEIGHT } from "./fieldStyles";
import { describedBy, useFieldIds } from "./useFieldIds";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends FieldTextProps {
  options: readonly SelectOption[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  /** Ref du bouton qui ouvre la liste. */
  ref?: ComponentProps<"button">["ref"];
  className?: string;
  "aria-describedby"?: string;
}

/**
 * Liste déroulante (09 §9, §9.1) sur Radix UI : clavier complet (Entrée, Espace et flèches pour
 * ouvrir, flèches pour choisir, saisie de la première lettre, Échap pour fermer), focus rendu au
 * bouton. Un `<select>` caché porte `name` et `required` pour le formulaire.
 *
 * La liste est rendue à la suite du bouton, pas dans un portail : elle reste dans l'espace
 * (`data-space`) et prend ses jetons (Oasis ou Registre). Elle est positionnée en `fixed` et
 * n'est pas coupée par un parent qui déborde.
 */
export function Select({
  label,
  hint,
  error,
  required,
  options,
  name,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  disabled,
  id,
  ref,
  className,
  "aria-describedby": extraDescribedBy,
}: SelectProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const ids = useFieldIds(id);
  return (
    <Field
      ids={ids}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <RadixSelect.Root
        name={name}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        required={required}
        disabled={disabled}
        dir={directionOf(language)}
      >
        <RadixSelect.Trigger
          ref={ref}
          id={ids.id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(hint && ids.hintId, error && ids.errorId, extraDescribedBy)}
          className={cn(
            FIELD_FRAME,
            FIELD_HEIGHT,
            "cursor-pointer justify-between text-start text-base sm:text-sm",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            "disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-60 aria-invalid:border-danger",
            "data-placeholder:text-muted",
          )}
        >
          <span className="min-w-0 truncate">
            <RadixSelect.Value placeholder={placeholder ?? t("field.selectPlaceholder")} />
          </span>
          <RadixSelect.Icon>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted" />
          </RadixSelect.Icon>
        </RadixSelect.Trigger>
        <RadixSelect.Content
          position="popper"
          sideOffset={4}
          className={cn(
            "z-30 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden",
            "rounded-md border border-border bg-surface-raised text-text shadow-lg",
            "data-[state=open]:animate-appear data-[state=open]:[animation-delay:0ms]",
          )}
        >
          <RadixSelect.Viewport className="p-1">
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </SelectItem>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Root>
    </Field>
  );
}

function SelectItem({
  value,
  disabled,
  children,
}: {
  value: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <RadixSelect.Item
      value={value}
      disabled={disabled}
      className={cn(
        "relative flex min-h-11 cursor-pointer items-center gap-2 rounded-sm ps-8 pe-3 text-base outline-none select-none sm:min-h-9 sm:text-sm",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-primary-soft",
      )}
    >
      <RadixSelect.ItemIndicator className="absolute start-2 inline-flex">
        <Check aria-hidden="true" className="size-4 text-primary" />
      </RadixSelect.ItemIndicator>
      <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
    </RadixSelect.Item>
  );
}
