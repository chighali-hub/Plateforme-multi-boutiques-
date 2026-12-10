/**
 * Langue de l'interface : détection, mémorisation et application au document
 * (docs/Documentation-frontend/04-architecture.md §6, 09-systeme-de-design.md §6).
 *
 * Ordre de choix : préférence mémorisée → langue du navigateur → français.
 */
export const SUPPORTED_LANGUAGES = ["fr", "ar"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = "fr";
export const LANGUAGE_STORAGE_KEY = "pmb:lang";

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

export function readStoredLanguage(): Language | null {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function storeLanguage(language: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Stockage indisponible (navigation privée) : la langue s'applique sans être mémorisée.
  }
}

/** Première langue prise en charge parmi celles du navigateur (« ar-MR » → « ar »). */
export function detectBrowserLanguage(
  languages: readonly string[] = window.navigator.languages,
): Language | null {
  for (const tag of languages) {
    const primary = tag.toLowerCase().split("-")[0];
    if (isLanguage(primary)) return primary;
  }
  return null;
}

export function detectLanguage(): Language {
  return readStoredLanguage() ?? detectBrowserLanguage() ?? DEFAULT_LANGUAGE;
}

export function directionOf(language: Language): "ltr" | "rtl" {
  return language === "ar" ? "rtl" : "ltr";
}

/** Pose `lang` et `dir` sur <html> : le RTL de toute l'interface en découle. */
export function applyDocumentLanguage(language: Language): void {
  document.documentElement.lang = language;
  document.documentElement.dir = directionOf(language);
}
