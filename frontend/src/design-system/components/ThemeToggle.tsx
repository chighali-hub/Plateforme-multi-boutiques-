import { type LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { type ChangeEvent, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";
import {
  applyThemePreference,
  changeThemePreference,
  readThemePreference,
  type ThemePreference,
} from "@/shared/lib/theme";

const OPTIONS: readonly { value: ThemePreference; Icon: LucideIcon }[] = [
  { value: "system", Icon: Monitor },
  { value: "light", Icon: Sun },
  { value: "dark", Icon: Moon },
];

/**
 * Choix du thème : Système (par défaut), Clair, Sombre, mémorisé dans `localStorage`
 * (`pmb:theme`, 09 §5). Groupe de boutons radio natifs : Tab entre dans le groupe, les flèches
 * changent de thème, le choix est annoncé avec son nom (« Sombre ») ; une infobulle le montre au
 * survol (09 §8). Le nouveau thème se révèle en cercle depuis l'option choisie.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const name = useId();
  const [preference, setPreference] = useState<ThemePreference>(readThemePreference);

  useEffect(() => {
    if (preference !== "system") return;
    // Préférence « système » : suivre un changement du réglage de l'appareil.
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyThemePreference("system");
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [preference]);

  const choose = (value: ThemePreference, event: ChangeEvent<HTMLInputElement>) => {
    const option = event.currentTarget.parentElement ?? event.currentTarget;
    const box = option.getBoundingClientRect();
    changeThemePreference(value, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
    setPreference(value);
  };

  return (
    <fieldset
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border border-border-input bg-surface p-0.5",
        className,
      )}
    >
      <legend className="sr-only">{t("theme.label")}</legend>
      {OPTIONS.map(({ value, Icon }) => (
        <label
          key={value}
          title={t(`theme.${value}`)}
          className={cn(
            "relative inline-flex size-10 cursor-pointer items-center justify-center rounded-sm text-text-secondary sm:size-8.5",
            "transition-colors duration-(--duration-fast) ease-standard hover:bg-surface-sunken hover:text-text",
            "has-checked:bg-primary-soft has-checked:text-primary",
            "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
          )}
        >
          <input
            type="radio"
            name={name}
            value={value}
            checked={preference === value}
            onChange={(event) => choose(value, event)}
            className="sr-only"
          />
          <Icon aria-hidden="true" className="size-5 sm:size-4" />
          <span className="sr-only">{t(`theme.${value}`)}</span>
        </label>
      ))}
    </fieldset>
  );
}
