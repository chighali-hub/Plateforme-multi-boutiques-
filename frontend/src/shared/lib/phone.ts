/**
 * Numéro mauritanien, mêmes règles que le validateur du backend (`apps/core/validators.py`,
 * `normalize_phone`) : espaces, points, tirets et parenthèses retirés, puis préfixe `+222` ou
 * `00222` retiré ; reste exactement 8 chiffres commençant par 2, 3 ou 4.
 * En plus : chiffres arabes convertis en chiffres latins (le backend ne les accepte pas).
 */
import { toLatinDigits } from "./digits";

/** Indicatif de la Mauritanie. */
export const MAURITANIA_COUNTRY_CODE = "222";

const SEPARATORS = /[\s.\-()]/g;
const PREFIXES = ["+222", "00222"] as const;
const PHONE_PATTERN = /^[234][0-9]{7}$/;

/** Numéro sur 8 chiffres (`"36123456"`), ou `null` s'il n'est pas valide. */
export function normalizePhone(value: string): string | null {
  let raw = toLatinDigits(value).replace(SEPARATORS, "");
  const prefix = PREFIXES.find((candidate) => raw.startsWith(candidate));
  if (prefix) raw = raw.slice(prefix.length);
  return PHONE_PATTERN.test(raw) ? raw : null;
}

/** Affichage par paires : `"36123456"` → `"36 12 34 56"`. */
export function formatPhone(phone: string): string {
  return phone.replace(/(\d{2})(?=\d)/g, "$1 ");
}

/** `tel:+222XXXXXXXX` pour un numéro normalisé sur 8 chiffres. */
export function telHref(phone: string): string {
  return `tel:+${MAURITANIA_COUNTRY_CODE}${phone}`;
}
