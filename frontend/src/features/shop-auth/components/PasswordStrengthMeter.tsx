import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";

import { type PasswordStrength, passwordStrength } from "../lib/password";

const FILLED: Record<PasswordStrength, number> = { weak: 1, medium: 2, strong: 3 };
const TONE: Record<PasswordStrength, string> = {
  weak: "bg-danger",
  medium: "bg-warning",
  strong: "bg-success",
};

/**
 * Indicateur de robustesse du mot de passe (03 §3.1) : trois segments et un texte (« Robustesse :
 * moyenne ») ; la couleur n'est jamais le seul indice. Masqué tant que le champ est vide.
 */
export function PasswordStrengthMeter({
  password,
  email,
  id,
}: {
  password: string;
  email?: string;
  id?: string;
}) {
  const { t } = useTranslation("shop-auth");
  if (!password) return null;
  const level = passwordStrength(password, email);
  return (
    <div id={id} className="flex flex-col gap-1.5">
      <div aria-hidden="true" className="flex gap-1">
        {[1, 2, 3].map((segment) => (
          <span
            key={segment}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-(--duration-fast)",
              segment <= FILLED[level] ? TONE[level] : "bg-surface-sunken",
            )}
          />
        ))}
      </div>
      <p aria-live="polite" className="text-xs text-text-secondary">
        {t("password.strength", { level: t(`password.levels.${level}`) })}
      </p>
    </div>
  );
}
