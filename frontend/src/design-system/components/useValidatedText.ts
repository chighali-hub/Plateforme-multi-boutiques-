import { type ChangeEvent, type FocusEvent, useState } from "react";

/**
 * Texte d'un champ contrôlé ou non, vérifié à la sortie du champ puis à chaque frappe (on ne
 * signale pas une erreur pendant la première saisie). `validate` renvoie le message d'erreur
 * traduit, ou `null` ; le message est aussi transmis au navigateur (`setCustomValidity`).
 */
export function useValidatedText({
  value,
  defaultValue,
  onChange,
  onBlur,
  validate,
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  validate: (text: string) => string | null;
}) {
  const [typed, setTyped] = useState(defaultValue ?? "");
  const [touched, setTouched] = useState(false);
  const text = value ?? typed;
  const problem = text.trim() === "" ? null : validate(text);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setTyped(next);
    event.target.setCustomValidity(next.trim() === "" ? "" : (validate(next) ?? ""));
    onChange?.(event);
  };
  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    setTouched(true);
    event.target.setCustomValidity(problem ?? "");
    onBlur?.(event);
  };
  return { text, error: touched ? problem : null, handleChange, handleBlur };
}
