import { type ComponentProps, type ReactNode, useState } from "react";

import { cn } from "@/shared/lib/cn";

import { Field, type FieldTextProps } from "./Field";
import { TICK_CONTROL } from "./fieldStyles";
import { describedBy, useFieldIds } from "./useFieldIds";

export interface RadioOption {
  value: string;
  label: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps
  extends Omit<ComponentProps<"fieldset">, "onChange" | "defaultValue">, FieldTextProps {
  name: string;
  options: readonly RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Disposition des choix ; `vertical` par défaut. */
  orientation?: "vertical" | "horizontal";
}

/**
 * Groupe de boutons radio (09 §9.1) : `fieldset` titré par sa `legend`, boutons natifs de même
 * `name`. Tab entre dans le groupe, les flèches changent le choix (comportement du navigateur).
 * La ref désigne le `fieldset`.
 */
export function RadioGroup({
  label,
  hint,
  error,
  required,
  name,
  options,
  value,
  defaultValue,
  onValueChange,
  disabled,
  orientation = "vertical",
  id,
  className,
  ref,
  ...props
}: RadioGroupProps) {
  const ids = useFieldIds(id);
  const [picked, setPicked] = useState(defaultValue);
  const current = value ?? picked;
  return (
    <Field
      ids={ids}
      as="fieldset"
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
      fieldsetProps={{
        ...props,
        ref,
        disabled,
        "aria-describedby": describedBy(hint && ids.hintId, error && ids.errorId),
      }}
    >
      <div
        className={cn(
          "flex gap-x-6 gap-y-2",
          orientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
        )}
      >
        {options.map((option) => {
          const optionId = `${ids.id}-${option.value}`;
          return (
            <div
              key={option.value}
              className="flex items-start gap-3 has-disabled:opacity-60 [&:has(:disabled)_label]:cursor-not-allowed"
            >
              <input
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                required={required}
                disabled={option.disabled}
                checked={current === undefined ? false : current === option.value}
                onChange={() => {
                  setPicked(option.value);
                  onValueChange?.(option.value);
                }}
                aria-describedby={option.hint ? `${optionId}-hint` : undefined}
                className={cn(
                  TICK_CONTROL,
                  "mt-0.5 size-5 rounded-full checked:border-[6px] checked:border-primary",
                  error && "border-danger",
                )}
              />
              <div className="flex flex-col gap-0.5">
                <label htmlFor={optionId} className="cursor-pointer text-sm text-text">
                  {option.label}
                </label>
                {option.hint && (
                  <p id={`${optionId}-hint`} className="text-sm text-muted">
                    {option.hint}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Field>
  );
}
