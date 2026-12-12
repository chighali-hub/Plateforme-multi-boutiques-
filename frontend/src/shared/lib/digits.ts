/**
 * Chiffres latins (09 §3) : un clavier arabe peut saisir des chiffres arabes-indiens (٠١٢…) ou
 * persans (۰۱۲…). L'API n'accepte que 0-9 : les champs de chiffres (téléphone, prix, code) les
 * convertissent avant de valider et d'envoyer.
 */
const ARABIC_INDIC_ZERO = 0x0660;
const PERSIAN_ZERO = 0x06f0;

export function toLatinDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => {
    const code = digit.charCodeAt(0);
    const zero = code >= PERSIAN_ZERO ? PERSIAN_ZERO : ARABIC_INDIC_ZERO;
    return String(code - zero);
  });
}
