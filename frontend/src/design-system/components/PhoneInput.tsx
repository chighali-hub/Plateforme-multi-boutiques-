import { useTranslation } from "react-i18next";

import { normalizePhone } from "@/shared/lib/phone";

import { FieldAddon } from "./FieldAddon";
import { Input, type InputProps } from "./Input";
import { useValidatedText } from "./useValidatedText";

export interface PhoneInputProps extends Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "startAddon" | "frameDir"
> {
  value?: string;
  defaultValue?: string;
  /** Numéro normalisé (8 chiffres) à chaque frappe, ou `null` s'il n'est pas valide. */
  onValueChange?: (phone: string | null) => void;
}

/**
 * Numéro de téléphone mauritanien (03, 09 §9.1) : indicatif « +222 » affiché dans le champ,
 * 8 chiffres commençant par 2, 3 ou 4. Mêmes règles que le validateur du backend : espaces,
 * points, tirets, parenthèses et préfixe `+222` ou `00222` retirés. Les chiffres arabes sont
 * convertis. Le formulaire envoie le numéro normalisé (champ caché portant `name`).
 */
export function PhoneInput({
  name,
  value,
  defaultValue,
  onChange,
  onBlur,
  onValueChange,
  error,
  ...props
}: PhoneInputProps) {
  const { t } = useTranslation();
  const field = useValidatedText({
    value,
    defaultValue,
    onChange: (event) => {
      onChange?.(event);
      onValueChange?.(normalizePhone(event.target.value));
    },
    onBlur,
    validate: (text) => (normalizePhone(text) === null ? t("field.phoneInvalid") : null),
  });
  return (
    <>
      <Input
        {...props}
        type="tel"
        inputMode="tel"
        autoComplete={props.autoComplete ?? "tel-national"}
        frameDir="ltr"
        startAddon={<FieldAddon>+222</FieldAddon>}
        value={field.text}
        onChange={field.handleChange}
        onBlur={field.handleBlur}
        error={error ?? field.error}
        inputClassName="tabular-nums"
      />
      {name && <input type="hidden" name={name} value={normalizePhone(field.text) ?? field.text} />}
    </>
  );
}
