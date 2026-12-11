// Vérifie que les traductions françaises et arabes ont exactement les mêmes clés
// (docs/Documentation-frontend/04-architecture.md §6, 06-strategie-de-tests.md §4).
//   - textes communs : src/shared/i18n/fr/<nom>.json ↔ src/shared/i18n/ar/<nom>.json ;
//   - fonctionnalités : src/features/<f>/locales/fr.json ↔ src/features/<f>/locales/ar.json ;
//   - design system : src/design-system/<dossier>/locales/fr.json ↔ …/ar.json (page /_design).
// Les pluriels i18next n'ont pas le même nombre de formes (français : one, many, other ;
// arabe : zero, one, two, few, many, other) : la comparaison porte sur la clé sans suffixe.
// Chaque clé plurielle doit avoir toutes les formes de sa langue (Intl.PluralRules), plus
// `_zero` si on le souhaite (i18next l'utilise pour 0 dans toutes les langues) ; une forme
// que la langue n'utilise jamais (`_two` en français) est signalée.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

/** Clés « a.b.c » d'un objet de traductions, avec les valeurs vides signalées à part. */
export function flattenKeys(value, prefix = "") {
  const keys = [];
  const empty = [];
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child !== null && typeof child === "object") {
      const nested = flattenKeys(child, path);
      keys.push(...nested.keys);
      empty.push(...nested.empty);
    } else {
      keys.push(path);
      if (typeof child !== "string" || child.trim() === "") empty.push(path);
    }
  }
  return { keys, empty };
}

const baseKey = (key) => key.replace(PLURAL_SUFFIX, "");

const LANGUAGE_NAMES = { fr: "français", ar: "arabe" };

/** Formes plurielles manquantes ou inutiles de chaque clé plurielle, pour la langue `lang`. */
export function pluralProblems(keys, lang, label) {
  const categories = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
  const groups = new Map();
  for (const key of keys) {
    const match = PLURAL_SUFFIX.exec(key);
    if (!match) continue;
    const base = baseKey(key);
    groups.set(base, [...(groups.get(base) ?? []), match[1]]);
  }
  const problems = [];
  const name = LANGUAGE_NAMES[lang] ?? lang;
  for (const [base, forms] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const missing = categories.filter((category) => !forms.includes(category));
    if (missing.length > 0) {
      problems.push(
        `${label} : formes plurielles absentes en ${name} : ${base} (${missing.join(", ")})`,
      );
    }
    const unused = forms.filter((form) => form !== "zero" && !categories.includes(form));
    if (unused.length > 0) {
      problems.push(
        `${label} : formes plurielles inutiles en ${name} : ${base} (${unused.join(", ")})`,
      );
    }
  }
  return problems;
}

/** Compare deux fichiers de traduction déjà lus ; renvoie la liste des problèmes. */
export function compareTranslations(fr, ar, label) {
  const problems = [];
  const frKeys = flattenKeys(fr);
  const arKeys = flattenKeys(ar);
  const frBase = new Set(frKeys.keys.map(baseKey));
  const arBase = new Set(arKeys.keys.map(baseKey));
  for (const key of [...frBase].sort()) {
    if (!arBase.has(key)) problems.push(`${label} : clé absente en arabe : ${key}`);
  }
  for (const key of [...arBase].sort()) {
    if (!frBase.has(key)) problems.push(`${label} : clé absente en français : ${key}`);
  }
  problems.push(...pluralProblems(frKeys.keys, "fr", label));
  problems.push(...pluralProblems(arKeys.keys, "ar", label));
  for (const key of frKeys.empty) problems.push(`${label} : valeur vide en français : ${key}`);
  for (const key of arKeys.empty) problems.push(`${label} : valeur vide en arabe : ${key}`);
  return problems;
}

/** Paires [fr, ar] de fichiers à comparer sous `srcDir`. */
export function translationPairs(srcDir) {
  const pairs = [];
  const sharedDir = join(srcDir, "shared", "i18n");
  const sharedFr = join(sharedDir, "fr");
  if (existsSync(sharedFr)) {
    for (const file of readdirSync(sharedFr).filter((name) => name.endsWith(".json"))) {
      pairs.push([join(sharedFr, file), join(sharedDir, "ar", file)]);
    }
  }
  for (const parent of ["features", "design-system"]) {
    const parentDir = join(srcDir, parent);
    if (!existsSync(parentDir)) continue;
    for (const folder of readdirSync(parentDir)) {
      const localesDir = join(parentDir, folder, "locales");
      if (existsSync(localesDir)) {
        pairs.push([join(localesDir, "fr.json"), join(localesDir, "ar.json")]);
      }
    }
  }
  return pairs;
}

/** Vérifie tous les fichiers de traduction de `srcDir`. */
export function checkTranslations(srcDir) {
  const problems = [];
  const pairs = translationPairs(srcDir);
  for (const [frFile, arFile] of pairs) {
    const label = relative(srcDir, frFile).replaceAll("\\", "/");
    if (!existsSync(frFile) || !existsSync(arFile)) {
      problems.push(`${label} : le fichier français ou arabe correspondant est absent`);
      continue;
    }
    const read = (file) => JSON.parse(readFileSync(file, "utf8"));
    problems.push(...compareTranslations(read(frFile), read(arFile), label));
  }
  return { checked: pairs.length, problems };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const srcDir = fileURLToPath(new URL("../src/", import.meta.url));
  const { checked, problems } = checkTranslations(srcDir);
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    console.error(`${problems.length} problème(s) de traduction.`);
    process.exit(1);
  }
  console.warn(`Traductions FR/AR identiques : ${checked} paire(s) de fichiers vérifiée(s).`);
}
