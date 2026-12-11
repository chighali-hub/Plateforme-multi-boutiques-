import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Input, type InputProps } from "./Input";
import { useFieldIds } from "./useFieldIds";

export type PasswordInputProps = Omit<InputProps, "type" | "endAddon" | "frameDir">;

/**
 * Mot de passe avec bouton « Afficher le mot de passe » (bouton bascule, `aria-pressed`). Le
 * navigateur remplit le champ (`current-password` par défaut ; `new-password` à l'inscription,
 * 08 §6). La valeur n'est jamais conservée ni journalisée par le composant.
 */
export function PasswordInput({
  id,
  autoComplete = "current-password",
  disabled,
  ...props
}: PasswordInputProps) {
  const { t } = useTranslation();
  const ids = useFieldIds(id);
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Input
      {...props}
      id={ids.id}
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      disabled={disabled}
      spellCheck={false}
      autoCapitalize="none"
      endAddon={
        <button
          type="button"
          aria-pressed={visible}
          aria-controls={ids.id}
          aria-label={t("field.showPassword")}
          title={t("field.showPassword")}
          disabled={disabled}
          onClick={() => setVisible((shown) => !shown)}
          className="-me-2 grid size-9 shrink-0 cursor-pointer place-items-center rounded-sm text-muted transition-colors duration-(--duration-fast) not-disabled:hover:text-text focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed sm:size-8"
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      }
    />
  );
}
