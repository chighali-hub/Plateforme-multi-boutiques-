/**
 * Configuration des traductions (i18next + react-i18next), 04-architecture.md §6.
 *
 * - Espaces de noms communs `common` et `errors` : inclus dans le paquet initial.
 * - Espace de noms d'une fonctionnalité (`src/features/<f>/locales/{fr,ar}.json`) : chargé à la
 *   demande, avec la page qui l'utilise. La liste des chargeurs est fournie par `src/app/i18n.ts`
 *   (`shared` ne connaît pas les fonctionnalités, 04 §3).
 * - Clés manquantes : signalées au gestionnaire installé par `setMissingKeyListener`
 *   (les tests échouent, 06 §4).
 */
import i18next, { type BackendModule, type ResourceKey } from "i18next";
import { initReactI18next } from "react-i18next";

import arCommon from "./ar/common.json";
import arErrors from "./ar/errors.json";
import frCommon from "./fr/common.json";
import frErrors from "./fr/errors.json";
import {
  applyDocumentLanguage,
  DEFAULT_LANGUAGE,
  detectLanguage,
  isLanguage,
  type Language,
  storeLanguage,
  SUPPORTED_LANGUAGES,
} from "./language";

export const SHARED_NAMESPACES = ["common", "errors"] as const;

export const sharedResources = {
  fr: { common: frCommon, errors: frErrors },
  ar: { common: arCommon, errors: arErrors },
} as const;

/** Charge les textes d'un espace de noms dans une langue (fichier JSON importé à la demande). */
export type NamespaceLoader = (language: Language) => Promise<ResourceKey>;

const namespaceLoaders = new Map<string, NamespaceLoader>();

export function registerNamespaceLoaders(loaders: Record<string, NamespaceLoader>): void {
  for (const [namespace, loader] of Object.entries(loaders)) {
    namespaceLoaders.set(namespace, loader);
  }
}

const lazyNamespacesBackend: BackendModule = {
  type: "backend",
  init() {},
  read(language, namespace, callback) {
    const loader = namespaceLoaders.get(namespace);
    if (!loader || !isLanguage(language)) {
      callback(new Error(`Espace de noms de traduction inconnu : ${namespace}`), null);
      return;
    }
    loader(language).then(
      (resources) => callback(null, resources),
      (error: unknown) => callback(error instanceof Error ? error : new Error(String(error)), null),
    );
  },
};

type MissingKeyListener = (language: string, namespace: string, key: string) => void;

let missingKeyListener: MissingKeyListener | null = null;

/**
 * Installe la fonction appelée pour chaque clé introuvable (null pour la retirer) ;
 * renvoie la fonction précédente, pour pouvoir la remettre.
 */
export function setMissingKeyListener(
  listener: MissingKeyListener | null,
): MissingKeyListener | null {
  const previous = missingKeyListener;
  missingKeyListener = listener;
  return previous;
}

export const i18n = i18next.createInstance();

i18n.on("languageChanged", (language) => {
  if (isLanguage(language)) applyDocumentLanguage(language);
});

void i18n
  .use(lazyNamespacesBackend)
  .use(initReactI18next)
  .init({
    initAsync: false,
    lng: detectLanguage(),
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    nonExplicitSupportedLngs: false,
    load: "languageOnly",
    ns: [...SHARED_NAMESPACES],
    defaultNS: "common",
    resources: sharedResources,
    // Les espaces de noms des fonctionnalités viennent du « backend » ci-dessus.
    partialBundledLanguages: true,
    interpolation: { escapeValue: false }, // React échappe déjà les textes (08 §3).
    returnNull: false,
    saveMissing: true,
    missingKeyHandler: (languages, namespace, key) => {
      for (const language of languages) missingKeyListener?.(language, namespace, key);
    },
    react: { useSuspense: true },
  });

export function currentLanguage(): Language {
  const language = i18n.resolvedLanguage ?? i18n.language;
  return isLanguage(language) ? language : DEFAULT_LANGUAGE;
}

/** Change la langue de l'interface et mémorise ce choix (pmb:lang). */
export async function changeLanguage(language: Language): Promise<void> {
  storeLanguage(language);
  await i18n.changeLanguage(language);
}
