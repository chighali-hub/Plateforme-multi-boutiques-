import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  applyThemePreference,
  readThemePreference,
  type ThemePreference,
} from "@/shared/lib/theme";

const PREFERENCES: readonly ThemePreference[] = ["system", "light", "dark"];

function isThemePreference(value: string): value is ThemePreference {
  return (PREFERENCES as readonly string[]).includes(value);
}

/**
 * Choix du thème (système, clair, sombre ; 09 §5). Liste native provisoire : la phase 2 fournit
 * `ThemeToggle` du design system, qui remplacera ce composant sans toucher aux coquilles.
 */
export function ThemeSelect() {
  const { t } = useTranslation();
  const id = useId();
  const [preference, setPreference] = useState<ThemePreference>(readThemePreference);

  useEffect(() => {
    if (preference !== "system") return;
    // Préférence « système » : suivre un changement du réglage de l'appareil.
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyThemePreference("system");
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [preference]);

  const choose = (value: string) => {
    if (!isThemePreference(value)) return;
    applyThemePreference(value);
    setPreference(value);
  };

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="sr-only">
        {t("theme.label")}
      </label>
      <select
        id={id}
        value={preference}
        onChange={(event) => choose(event.target.value)}
        className="rounded-md border border-border-input bg-surface px-2 py-1.5 text-sm text-text"
      >
        {PREFERENCES.map((value) => (
          <option key={value} value={value}>
            {t(`theme.${value}`)}
          </option>
        ))}
      </select>
    </div>
  );
}
