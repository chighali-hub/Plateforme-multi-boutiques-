import { useTranslation } from "react-i18next";

import { changeLanguage, type Language } from "@/shared/i18n";

/**
 * Bascule FR / عربي. Élément natif provisoire : la phase 2 fournit `LanguageSwitch` du design
 * system (09 §9), qui remplacera ce composant sans toucher aux coquilles. Le bouton porte le nom
 * de la langue proposée, écrit dans cette langue (attribut `lang`).
 */
export function LanguageSwitch() {
  // Langue lue dans le hook (valeur réactive) : le compilateur React recalcule `target` et le
  // gestionnaire de clic à chaque changement de langue.
  const { t, i18n } = useTranslation();
  const target: Language = i18n.resolvedLanguage === "ar" ? "fr" : "ar";
  return (
    <button
      type="button"
      lang={target}
      onClick={() => void changeLanguage(target)}
      className="rounded-md border border-border-input bg-surface px-3 py-1.5 text-sm font-medium text-text hover:bg-surface-sunken"
    >
      {t(`language.${target}`)}
    </button>
  );
}
