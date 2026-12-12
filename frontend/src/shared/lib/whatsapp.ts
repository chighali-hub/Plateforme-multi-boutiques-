/**
 * Lien WhatsApp (`wa.me`). Il suit les mêmes règles que `build_whatsapp_url` du backend
 * (`apps/core/whatsapp.py`) : `https://wa.me/222<numéro sur 8 chiffres>`, suivi de
 * `?text=<texte encodé>` si un texte est donné. L'encodage reproduit `quote(text, safe="")` de
 * Python : `encodeURIComponent` laisse `!'()*` tels quels, Python les encode.
 */
import { MAURITANIA_COUNTRY_CODE } from "./phone";

export const WHATSAPP_BASE_URL = "https://wa.me/";

/** Encodage identique à `urllib.parse.quote(value, safe="")`. */
export function encodeQueryValue(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/** `phone` : numéro déjà normalisé sur 8 chiffres (`normalizePhone`). */
export function buildWhatsAppUrl(phone: string, text?: string): string {
  const url = `${WHATSAPP_BASE_URL}${MAURITANIA_COUNTRY_CODE}${phone}`;
  return text ? `${url}?text=${encodeQueryValue(text)}` : url;
}
