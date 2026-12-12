import { type ComponentProps, useState } from "react";
import { useTranslation } from "react-i18next";

import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { contrastRatio, ensureContrast, normalizeHexColor, readableOn } from "@/shared/lib/color";
import { formatNumber } from "@/shared/lib/format";

import { Field, type FieldTextProps } from "./Field";
import { FIELD_CONTROL, FIELD_FRAME, FIELD_HEIGHT } from "./fieldStyles";
import { describedBy, useFieldIds } from "./useFieldIds";

export interface ColorPickerProps
  extends
    Omit<ComponentProps<"input">, "type" | "value" | "defaultValue" | "onChange" | "size">,
    FieldTextProps {
  /** Couleur `#RRGGBB`. */
  value?: string;
  defaultValue?: string;
  /** Couleur valide, normalisée en majuscules (`#1E4B8F`), comme la stocke le backend. */
  onChange?: (color: string) => void;
  className?: string;
}

/**
 * Couleur du design d'une boutique (09 §9.1, §2.5) : palette native et saisie `#RRGGBB`
 * synchronisées, aperçu d'un bouton avec le texte lisible (`readableOn`) et le contraste
 * obtenu après correction (`ensureContrast`). Les couleurs viennent des données : posées en
 * style, pas en classe.
 */
export function ColorPicker({
  label,
  hint,
  error,
  required,
  id,
  name,
  value,
  defaultValue = "#000000",
  onChange,
  onBlur,
  disabled,
  className,
  "aria-describedby": extraDescribedBy,
  ...props
}: ColorPickerProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const ids = useFieldIds(id);
  const [chosen, setChosen] = useState(() => normalizeHexColor(defaultValue) ?? "#000000");
  const [text, setText] = useState<string | null>(null);
  const color = (value === undefined ? null : normalizeHexColor(value)) ?? chosen;
  const shownText = text ?? color;
  const invalid = text !== null && normalizeHexColor(text) === null;
  const shownError = error ?? (invalid ? t("field.colorInvalid") : null);

  const choose = (next: string) => {
    setChosen(next);
    onChange?.(next);
  };
  const button = ensureContrast(color);
  const buttonText = readableOn(button);
  const ratio = formatNumber(contrastRatio(buttonText, button), language, {
    maximumFractionDigits: 2,
  });

  return (
    <Field
      ids={ids}
      label={label}
      hint={hint}
      error={shownError}
      required={required}
      className={className}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div dir="ltr" className={cn(FIELD_FRAME, FIELD_HEIGHT, "w-40 ps-1.5")}>
          <input
            type="color"
            value={color.toLowerCase()}
            disabled={disabled}
            aria-label={t("field.colorPalette")}
            title={t("field.colorPalette")}
            onChange={(event) => {
              setText(null);
              choose(event.target.value.toUpperCase());
            }}
            className="size-8 shrink-0 cursor-pointer rounded-sm border border-border bg-transparent p-0 disabled:cursor-not-allowed [&::-moz-color-swatch]:rounded-sm [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
          />
          <input
            {...props}
            id={ids.id}
            name={name}
            type="text"
            value={shownText}
            required={required}
            disabled={disabled}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={shownError ? true : undefined}
            aria-describedby={describedBy(
              hint && ids.hintId,
              shownError && ids.errorId,
              `${ids.id}-ratio`,
              extraDescribedBy,
            )}
            onChange={(event) => {
              const next = event.target.value;
              setText(next);
              const normalized = normalizeHexColor(next);
              if (normalized) choose(normalized);
            }}
            onBlur={(event) => {
              // Saisie valide réécrite au format stocké ; saisie invalide laissée pour correction.
              if (text !== null && normalizeHexColor(text)) setText(null);
              onBlur?.(event);
            }}
            className={cn(FIELD_CONTROL, "h-full font-mono uppercase")}
          />
        </div>
        <div className="flex items-center gap-2">
          <span
            className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium"
            style={{ backgroundColor: color, color: readableOn(color) }}
          >
            {t("field.colorText")}
          </span>
          <span
            className="inline-flex h-9 items-center rounded-md px-3 text-sm font-semibold"
            style={{ backgroundColor: button, color: buttonText }}
          >
            {t("field.colorButton")}
          </span>
          <span id={`${ids.id}-ratio`} className="text-xs text-muted tabular-nums">
            {t("field.colorRatio", { ratio })}
          </span>
        </div>
      </div>
    </Field>
  );
}
