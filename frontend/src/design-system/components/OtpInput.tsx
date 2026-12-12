import { type ComponentProps, useState } from "react";

import { toLatinDigits } from "@/shared/lib/digits";
import { cn } from "@/shared/lib/cn";

import { Field, type FieldTextProps } from "./Field";
import { describedBy, useFieldIds } from "./useFieldIds";

/** Longueur du code reçu par e-mail (backend : `OTP_DIGITS`). */
export const OTP_LENGTH = 6;

export interface OtpInputProps
  extends
    Omit<
      ComponentProps<"input">,
      "value" | "defaultValue" | "onChange" | "type" | "maxLength" | "size"
    >,
    FieldTextProps {
  value?: string;
  defaultValue?: string;
  /** Code saisi (chiffres latins uniquement, au plus 6). */
  onChange?: (code: string) => void;
  /** Appelé quand les 6 chiffres sont saisis (envoi automatique possible). */
  onComplete?: (code: string) => void;
  className?: string;
}

/** Garde les chiffres d'un texte collé ou tapé (« 123 456 », « Code : ١٢٣٤٥٦ »). */
function digitsOf(text: string): string {
  return toLatinDigits(text)
    .replace(/[^0-9]/g, "")
    .slice(0, OTP_LENGTH);
}

/**
 * Code à 6 chiffres reçu par e-mail (03, 09 §9.1) : six cases affichées, un seul champ réel. Le
 * lecteur d'écran lit un champ et son libellé ; le remplissage automatique du téléphone
 * (`autocomplete="one-time-code"`) et le collage d'un code complet remplissent toutes les cases.
 * Chiffres latins, cases de gauche à droite dans les deux langues (09 §6). Le code n'est ni
 * conservé ni journalisé (08 §6).
 */
export function OtpInput({
  label,
  hint,
  error,
  required,
  id,
  value,
  defaultValue,
  onChange,
  onComplete,
  disabled,
  className,
  "aria-describedby": extraDescribedBy,
  ...props
}: OtpInputProps) {
  const ids = useFieldIds(id);
  const [typed, setTyped] = useState(() => digitsOf(defaultValue ?? ""));
  const [focused, setFocused] = useState(false);
  const code = value === undefined ? typed : digitsOf(value);
  const active = Math.min(code.length, OTP_LENGTH - 1);

  return (
    <Field
      ids={ids}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <div dir="ltr" className="relative flex w-fit gap-2">
        {Array.from({ length: OTP_LENGTH }, (_, index) => (
          <span
            key={index}
            aria-hidden="true"
            data-otp-cell=""
            className={cn(
              "grid size-11 place-items-center rounded-md border border-border-input bg-surface text-lg font-semibold text-text tabular-nums sm:size-12",
              "transition-[border-color] duration-(--duration-fast) ease-standard",
              error && "border-danger",
              disabled && "bg-surface-sunken opacity-60",
              focused && index === active && "outline-2 outline-offset-2 outline-ring",
            )}
          >
            {code[index] ?? ""}
          </span>
        ))}
        <input
          {...props}
          id={ids.id}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern={`[0-9]{${OTP_LENGTH}}`}
          spellCheck={false}
          value={code}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(hint && ids.hintId, error && ids.errorId, extraDescribedBy)}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          onChange={(event) => {
            const next = digitsOf(event.target.value);
            setTyped(next);
            onChange?.(next);
            if (next.length === OTP_LENGTH && next !== code) onComplete?.(next);
          }}
          className="absolute inset-0 size-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
        />
      </div>
    </Field>
  );
}
