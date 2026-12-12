import { formatPhone, MAURITANIA_COUNTRY_CODE, normalizePhone } from "@/shared/lib/phone";

/** Isolement bidirectionnel (LRI … PDI) : le numéro reste de gauche à droite dans un texte arabe. */
const LTR_ISOLATE = "⁦";
const POP_ISOLATE = "⁩";

/** `"22334455"` → « +222 22 33 44 55 », isolé pour l'arabe ; un numéro non reconnu reste tel quel. */
export function displayPhone(phone: string): string {
  const normalized = normalizePhone(phone);
  const shown = normalized ? `+${MAURITANIA_COUNTRY_CODE} ${formatPhone(normalized)}` : phone;
  return `${LTR_ISOLATE}${shown}${POP_ISOLATE}`;
}
