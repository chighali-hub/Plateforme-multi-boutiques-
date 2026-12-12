import { useTranslation } from "react-i18next";

import { DEFAULT_LANGUAGE, isLanguage, type Language } from "./language";

/**
 * Langue affichée, lue dans le hook de react-i18next : la valeur est réactive, le composant est
 * recalculé à chaque changement de langue (règle du React Compiler, 04 §2.3).
 */
export function useLanguage(): Language {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  return language && isLanguage(language) ? language : DEFAULT_LANGUAGE;
}
