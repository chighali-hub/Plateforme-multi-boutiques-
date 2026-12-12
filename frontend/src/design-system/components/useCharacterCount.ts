import { type ChangeEvent, useState } from "react";
import { useTranslation } from "react-i18next";

/**
 * Compteur de caractères « 12 / 500 » sous un champ limité par `maxLength` (09 §9.1). Suit la
 * valeur contrôlée si elle est donnée, sinon la saisie.
 */
export function useCharacterCount<E extends HTMLInputElement | HTMLTextAreaElement>({
  value,
  defaultValue,
  maxLength,
  enabled,
  onChange,
}: {
  value?: string | number | readonly string[];
  defaultValue?: string | number | readonly string[];
  maxLength?: number;
  enabled: boolean;
  onChange?: (event: ChangeEvent<E>) => void;
}) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState(() => String(defaultValue ?? "").length);
  const current = value === undefined ? typed : String(value).length;
  const counter =
    enabled && maxLength !== undefined
      ? t("field.counter", { current, max: maxLength })
      : undefined;
  const handleChange = (event: ChangeEvent<E>) => {
    setTyped(event.target.value.length);
    onChange?.(event);
  };
  return { counter, handleChange };
}
