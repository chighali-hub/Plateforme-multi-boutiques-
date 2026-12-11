import { useTranslation } from "react-i18next";

import { useLanguage } from "@/shared/i18n";
import { CURRENCY, formatNumber } from "@/shared/lib/format";
import { parsePrice, PRICE_MAX, PRICE_MIN } from "@/shared/lib/price";

import { FieldAddon } from "./FieldAddon";
import { Input, type InputProps } from "./Input";
import { useValidatedText } from "./useValidatedText";

export interface PriceInputProps extends Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "endAddon" | "frameDir" | "min" | "max"
> {
  value?: string;
  defaultValue?: string;
  /** Bornes (par défaut celles d'un prix de produit : 1 à 100 000 000 MRU). */
  min?: number;
  max?: number;
  /** Montant entier à chaque frappe, ou `null` s'il n'est pas valide. */
  onValueChange?: (amount: number | null) => void;
}

/**
 * Montant en ouguiyas (09 §9.1, §20) : nombre entier, sans décimales, suffixe « MRU » dans le
 * champ, chiffres tabulaires alignés à la fin, clavier numérique. Les espaces de groupement
 * (« 2 500 ») et les chiffres arabes sont acceptés. Le formulaire envoie l'entier (champ caché).
 */
export function PriceInput({
  name,
  value,
  defaultValue,
  min = PRICE_MIN,
  max = PRICE_MAX,
  onChange,
  onBlur,
  onValueChange,
  error,
  ...props
}: PriceInputProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const amountOf = (text: string) => {
    const parsed = parsePrice(text, { min, max });
    return parsed.ok ? parsed.value : null;
  };
  const field = useValidatedText({
    value,
    defaultValue,
    onChange: (event) => {
      onChange?.(event);
      onValueChange?.(amountOf(event.target.value));
    },
    onBlur,
    validate: (text) => {
      const parsed = parsePrice(text, { min, max });
      if (parsed.ok) return null;
      if (parsed.problem === "notInteger") return t("field.priceNotInteger");
      return t("field.priceRange", {
        min: formatNumber(min, language),
        max: formatNumber(max, language),
      });
    },
  });
  const amount = amountOf(field.text);
  return (
    <>
      <Input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete={props.autoComplete ?? "off"}
        frameDir="ltr"
        endAddon={<FieldAddon>{CURRENCY}</FieldAddon>}
        value={field.text}
        onChange={field.handleChange}
        onBlur={field.handleBlur}
        error={error ?? field.error}
        inputClassName="text-end tabular-nums"
      />
      {name && (
        <input type="hidden" name={name} value={amount === null ? field.text : String(amount)} />
      )}
    </>
  );
}
