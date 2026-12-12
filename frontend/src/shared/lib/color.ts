/**
 * Contrastes WCAG 2.x et couleurs propres à chaque boutique (09-systeme-de-design.md §2.5).
 *
 * Une boutique choisit librement `primary_color` et `accent_color` : le texte posé dessus est
 * calculé (`readableOn`) et, pour un bouton, la couleur est assombrie jusqu'au contraste minimal
 * (`ensureContrast`). Le script `npm run check:contrast` réutilise ces fonctions pour vérifier
 * les jetons de `tokens.css` (09 §23) : le module n'a donc aucune dépendance.
 */

/** Couleur sRGB, composantes de 0 à 255 (valeurs décimales admises). */
export type Rgb = readonly [number, number, number];

/** Texte clair et texte sombre proposés sur une couleur de boutique (09 §2.5). */
export const LIGHT_TEXT = "#FFFFFF";
export const DARK_TEXT = "#1F2933";
export type ReadableText = typeof LIGHT_TEXT | typeof DARK_TEXT;

/** Contraste minimal d'un texte courant (WCAG AA). */
export const AA_TEXT = 4.5;

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** `#RGB` ou `#RRGGBB` → composantes ; lève une `RangeError` pour toute autre valeur. */
export function parseHex(hex: string): Rgb {
  const match = HEX_COLOR.exec(hex.trim());
  if (!match?.[1]) throw new RangeError(`Couleur hexadécimale invalide : ${hex}`);
  const digits =
    match[1].length === 3 ? [...match[1]].map((digit) => digit + digit).join("") : match[1];
  return [
    Number.parseInt(digits.slice(0, 2), 16),
    Number.parseInt(digits.slice(2, 4), 16),
    Number.parseInt(digits.slice(4, 6), 16),
  ];
}

/** Composantes → `#RRGGBB` (majuscules, composantes arrondies et bornées). */
export function toHex(rgb: Rgb): string {
  return `#${rgb
    .map((channel) =>
      Math.round(Math.min(255, Math.max(0, channel)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;
}

function linearChannel(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Luminance relative (formule WCAG 2.x), de 0 (noir) à 1 (blanc). */
export function relativeLuminance(color: Rgb | string): number {
  const [red, green, blue] = typeof color === "string" ? parseHex(color) : color;
  return 0.2126 * linearChannel(red) + 0.7152 * linearChannel(green) + 0.0722 * linearChannel(blue);
}

/** Rapport de contraste entre deux couleurs, de 1 à 21 (l'ordre des couleurs est indifférent). */
export function contrastRatio(first: Rgb | string, second: Rgb | string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Texte le plus lisible sur `hex` : blanc ou `#1F2933`, celui qui contraste le plus. */
export function readableOn(hex: string): ReadableText {
  return contrastRatio(LIGHT_TEXT, hex) > contrastRatio(DARK_TEXT, hex) ? LIGHT_TEXT : DARK_TEXT;
}

/** Meilleur contraste obtenu par le texte de `readableOn` sur cette couleur. */
function bestTextContrast(color: Rgb): number {
  return Math.max(contrastRatio(LIGHT_TEXT, color), contrastRatio(DARK_TEXT, color));
}

/**
 * Couleur de fond d'un bouton aux couleurs d'une boutique : `hex` lui-même si le texte de
 * `readableOn` atteint `min` ; sinon `hex` assombri par pas de 5 % (vers le noir) jusqu'à
 * l'atteindre. Le texte à poser dessus est `readableOn(résultat)`. La couleur affichée en
 * décoration (fond de carte, bandeau) reste celle de la boutique (09 §2.5).
 */
export function ensureContrast(hex: string, min: number = AA_TEXT): string {
  const original = parseHex(hex);
  for (let step = 0; step <= 20; step += 1) {
    const factor = 1 - step * 0.05;
    const color: Rgb = [original[0] * factor, original[1] * factor, original[2] * factor];
    const rounded = parseHex(toHex(color));
    if (bestTextContrast(rounded) >= min) return toHex(rounded);
  }
  // Seuil supérieur à 21 : impossible à atteindre, le noir donne le meilleur contraste.
  return "#000000";
}

/**
 * Couleur saisie par une boutique, mêmes règles que le backend (`normalize_hex_color`) : espaces
 * retirés, majuscules, exactement `#RRGGBB`. Renvoie `null` si la valeur n'est pas valide.
 */
export function normalizeHexColor(value: string): string | null {
  const color = value.trim().toUpperCase();
  return /^#[0-9A-F]{6}$/.test(color) ? color : null;
}

/** `hex` assombri vers le noir : `amount` = 0,12 retire 12 % de chaque composante. */
export function darken(hex: string, amount: number): string {
  const factor = 1 - Math.min(1, Math.max(0, amount));
  const [red, green, blue] = parseHex(hex);
  return toHex([red * factor, green * factor, blue * factor]);
}

/** Écart entre les deux couleurs du dégradé d'une `ShopCard` (09 §9.2). */
export const SHOP_CARD_GRADIENT = 0.12;

export interface ShopCardPalette {
  /** Haut du dégradé : la couleur de la boutique (assombrie seulement si nécessaire). */
  from: string;
  /** Bas du dégradé : `from` assombri de 12 %. */
  to: string;
  /** Texte lisible (≥ 4,5:1) sur **tout** le dégradé : blanc ou `#1F2933`. */
  text: ReadableText;
}

function worstContrast(text: string, from: string, to: string): number {
  return Math.min(contrastRatio(text, from), contrastRatio(text, to));
}

/**
 * Couleurs d'une `ShopCard` (09 §2.5 et §9.2) : dégradé de `primary_color` vers cette couleur
 * assombrie de 12 %, nom et description posés dessus. Le texte retenu est celui qui garde le
 * meilleur contraste aux deux bouts du dégradé. Si aucun n'atteint 4,5:1 (couleur moyenne, ni
 * claire ni foncée), le dégradé part de la couleur assombrie par pas de 5 %, comme pour un
 * bouton : le nom de la boutique doit rester lisible.
 */
export function shopCardPalette(hex: string): ShopCardPalette {
  const original = parseHex(hex);
  let best: ShopCardPalette = { from: "#000000", to: "#000000", text: LIGHT_TEXT };
  for (let step = 0; step <= 20; step += 1) {
    const factor = 1 - step * 0.05;
    const from = toHex([original[0] * factor, original[1] * factor, original[2] * factor]);
    const to = darken(from, SHOP_CARD_GRADIENT);
    const text =
      worstContrast(LIGHT_TEXT, from, to) >= worstContrast(DARK_TEXT, from, to)
        ? LIGHT_TEXT
        : DARK_TEXT;
    best = { from, to, text };
    if (worstContrast(text, from, to) >= AA_TEXT) return best;
  }
  return best;
}
