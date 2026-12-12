/**
 * Formatage des nombres, montants et dates (09-systeme-de-design.md §3).
 *
 * - Chiffres latins (0-9) dans les deux langues, l'usage courant en Mauritanie
 *   (`numberingSystem: "latn"`).
 * - Milliers séparés par une espace fine insécable dans les deux langues : « 2 500 ». `ar-MR`
 *   écrirait « 2.500 », que le champ de prix refuse (confusion avec une décimale, price.ts).
 * - Montants suivis de « MRU », séparés par une espace insécable : « 2 500 MRU ».
 * - Conventions mauritaniennes (`fr-MR`, `ar-MR`), horloge sur 24 heures.
 *
 * La langue est passée en paramètre : un composant la lit avec `useTranslation()` (valeur
 * réactive, 04 §2.3), jamais dans une variable du module.
 */
import type { Language } from "@/shared/i18n";

const LOCALES: Record<Language, string> = { fr: "fr-MR", ar: "ar-MR" };

/** Étiquette de langue passée à `Intl` pour une langue de l'interface. */
export function intlLocale(language: Language): string {
  return LOCALES[language];
}

/** Code de la monnaie, affiché tel quel dans les deux langues (09 §24). */
export const CURRENCY = "MRU";

const NO_BREAK_SPACE = " ";

/** Espace fine insécable (U+202F) entre les groupes de milliers. */
const GROUP_SEPARATOR = "\u202F";

/** Montant reçu de l'API : nombre, ou chaîne décimale (`"2500.00"`). */
export type Amount = number | string;

function toNumber(value: Amount): number {
  const number = typeof value === "number" ? value : Number(value.trim());
  if (!Number.isFinite(number) || (typeof value === "string" && value.trim() === "")) {
    throw new RangeError(`Montant invalide : ${String(value)}`);
  }
  return number;
}

/** Nombre en chiffres latins : `formatNumber(2500, "ar")` → « 2 500 ». */
export function formatNumber(
  value: Amount,
  language: Language,
  options: Intl.NumberFormatOptions = {},
): string {
  return new Intl.NumberFormat(intlLocale(language), {
    maximumFractionDigits: 2,
    ...options,
    numberingSystem: "latn",
  })
    .formatToParts(toNumber(value))
    .map((part) => (part.type === "group" ? GROUP_SEPARATOR : part.value))
    .join("");
}

/** Montant en ouguiyas : `formatMoney("2500.00", "fr")` → « 2 500 MRU » (jusqu'à 2 décimales). */
export function formatMoney(amount: Amount, language: Language): string {
  return `${formatNumber(amount, language)}${NO_BREAK_SPACE}${CURRENCY}`;
}

/** Proportion de 0 à 1 en pourcentage entier : `formatPercent(0.4, "fr")` → « 40 % ». */
export function formatPercent(ratio: number, language: Language): string {
  return formatNumber(ratio, language, { style: "percent", maximumFractionDigits: 0 });
}

/**
 * Formes de date :
 * - `date` : jour/mois/année (« 11/12/2026 »), tableaux et listes ;
 * - `long` : « 11 décembre 2026 » ;
 * - `dateTime` : « 11 déc. 2026, 14:05 » ;
 * - `time` : « 14:05 ».
 */
export type DateFormat = "date" | "long" | "dateTime" | "time";

const DATE_OPTIONS: Record<DateFormat, Intl.DateTimeFormatOptions> = {
  date: { day: "2-digit", month: "2-digit", year: "numeric" },
  long: { dateStyle: "long" },
  dateTime: { dateStyle: "medium", timeStyle: "short", hourCycle: "h23" },
  time: { timeStyle: "short", hourCycle: "h23" },
};

/** Date de l'API (ISO 8601), horodatage ou `Date` → objet `Date` ; `RangeError` si invalide. */
export function toDate(value: Date | string | number): Date {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new RangeError(`Date invalide : ${String(value)}`);
  return date;
}

/**
 * Date en chiffres latins, dans le fuseau du navigateur (ou `timeZone` s'il est donné) :
 * `formatDate("2026-12-11T14:05:00Z", "fr", "long")` → « 11 décembre 2026 ».
 */
export function formatDate(
  value: Date | string | number,
  language: Language,
  format: DateFormat = "date",
  timeZone?: string,
): string {
  return new Intl.DateTimeFormat(intlLocale(language), {
    ...DATE_OPTIONS[format],
    numberingSystem: "latn",
    ...(timeZone ? { timeZone } : {}),
  }).format(toDate(value));
}
