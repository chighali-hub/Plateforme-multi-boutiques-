/**
 * Branche les traductions des fonctionnalités (`src/features/<f>/locales/{fr,ar}.json`) sur
 * i18next : chaque fichier devient un morceau chargé à la demande, avec la première page de
 * la fonctionnalité. L'espace de noms porte le nom du dossier de la fonctionnalité.
 */
import type { ResourceKey } from "i18next";

import { isLanguage, type NamespaceLoader, registerNamespaceLoaders } from "@/shared/i18n";

type LocaleModule = { default: ResourceKey };

const localeFiles = import.meta.glob<LocaleModule>("../features/*/locales/*.json");

const LOCALE_PATH = /\/features\/([^/]+)\/locales\/([a-z]+)\.json$/;

export function featureNamespaceLoaders(
  files: Record<string, () => Promise<LocaleModule>>,
): Record<string, NamespaceLoader> {
  const byNamespace = new Map<string, Map<string, () => Promise<LocaleModule>>>();
  for (const [path, load] of Object.entries(files)) {
    const match = LOCALE_PATH.exec(path);
    if (!match) continue;
    const [, namespace = "", language = ""] = match;
    if (!isLanguage(language)) continue;
    const languages = byNamespace.get(namespace) ?? new Map();
    languages.set(language, load);
    byNamespace.set(namespace, languages);
  }
  const loaders: Record<string, NamespaceLoader> = {};
  for (const [namespace, languages] of byNamespace) {
    loaders[namespace] = async (language) => {
      const load = languages.get(language);
      if (!load) throw new Error(`Traductions absentes : ${namespace} (${language})`);
      return (await load()).default;
    };
  }
  return loaders;
}

const loaders = featureNamespaceLoaders(localeFiles);

registerNamespaceLoaders(loaders);

// Textes de la page /_design (présentation du design system) : développement seulement. Vite
// remplace la condition par `false` au build : les fichiers ne sont pas dans la production.
if (import.meta.env.DEV) {
  registerNamespaceLoaders({
    design: async (language) =>
      ((await import(`../design-system/showcase/locales/${language}.json`)) as LocaleModule)
        .default,
  });
}

/** Espaces de noms des fonctionnalités qui ont des traductions. */
export const FEATURE_NAMESPACES = Object.keys(loaders);
