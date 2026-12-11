/**
 * Prix d'un produit en MRU : entier, de 1 à 100 000 000 (backend : `PRODUCT_PRICE_MIN`,
 * `PRODUCT_PRICE_MAX`, `IntegerField`). Les espaces de groupement sont acceptés (« 2 500 »),
 * pas les décimales ni les séparateurs ambigus (« 2.500 », « 2,5 »).
 */
import { toLatinDigits } from "./digits";

export const PRICE_MIN = 1;
export const PRICE_MAX = 100_000_000;

export type PriceProblem = "notInteger" | "outOfRange";

export type PriceResult =
  | { ok: true; value: number }
  | { ok: false; problem: PriceProblem }
  | { ok: false; problem: "empty" };

// Espaces, insécables et fines insécables (celles que produit Intl en français).
const GROUP_SPACES = /[\s\u00A0\u202F]/g;

export function parsePrice(
  input: string,
  { min = PRICE_MIN, max = PRICE_MAX }: { min?: number; max?: number } = {},
): PriceResult {
  const raw = toLatinDigits(input).replace(GROUP_SPACES, "");
  if (raw === "") return { ok: false, problem: "empty" };
  if (!/^[0-9]+$/.test(raw)) return { ok: false, problem: "notInteger" };
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    return { ok: false, problem: "outOfRange" };
  }
  return { ok: true, value };
}
