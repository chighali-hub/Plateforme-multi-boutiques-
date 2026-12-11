// Vérifie les contrastes des jetons de src/design-system/tokens.css
// (docs/Documentation-frontend/09-systeme-de-design.md §2.3 et §23).
//
// Les quatre thèmes sont reconstitués comme le fait la cascade CSS :
//   - Oasis clair    : :root ;
//   - Oasis sombre   : :root + [data-theme="dark"] ;
//   - Registre clair : :root + [data-space="admin"] ;
//   - Registre sombre: :root + [data-theme="dark"] + [data-space="admin"]
//                      + [data-theme="dark"] [data-space="admin"].
// Chaque paire (texte ou élément sur un fond) doit atteindre son seuil WCAG : 4,5 pour un texte,
// 3 pour un contour de champ, l'anneau de focus ou le remplissage d'un bouton. Une valeur changée
// dans tokens.css qui passe sous un seuil fait échouer la CI (job front-lint).
//
// Formats de couleur lus : #rgb, #rrggbb, oklch(L% C H) et var(--autre-jeton).
// Les calculs de contraste sont ceux de l'application (src/shared/lib/color.ts).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { contrastRatio, parseHex } from "../src/shared/lib/color.ts";

export const TEXT = 4.5;
export const UI = 3;

const ROOT = ":root";
const DARK = '[data-theme="dark"]';
const ADMIN = '[data-space="admin"]';
const ADMIN_DARK = '[data-theme="dark"] [data-space="admin"]';

/** Thèmes vérifiés : nom affiché et blocs de déclarations appliqués dans l'ordre. */
export const THEMES = [
  { name: "Oasis clair", blocks: [ROOT] },
  { name: "Oasis sombre", blocks: [ROOT, DARK] },
  { name: "Registre clair", blocks: [ROOT, ADMIN] },
  { name: "Registre sombre", blocks: [ROOT, DARK, ADMIN, ADMIN_DARK] },
];

/** @typedef {[foreground: string, background: string, minimum: number, usage: string]} Pair */

/**
 * [premier plan, fond, seuil, usage] : les combinaisons réellement employées par les composants.
 * @type {Pair[]}
 */
export const PAIRS = [
  ["text", "bg", TEXT, "texte courant sur le fond de page"],
  ["text", "surface", TEXT, "texte courant sur une carte"],
  ["text", "surface-raised", TEXT, "texte d'un menu ou d'une fenêtre"],
  ["text", "surface-sunken", TEXT, "texte d'une zone en retrait"],
  ["text-secondary", "bg", TEXT, "texte secondaire sur le fond de page"],
  ["text-secondary", "surface", TEXT, "texte secondaire sur une carte"],
  ["text-muted", "bg", TEXT, "aide, date ou légende sur le fond de page"],
  ["text-muted", "surface", TEXT, "aide, date ou légende sur une carte"],
  ["text-muted", "surface-raised", TEXT, "aide dans un menu ou une fenêtre"],
  ["primary", "bg", TEXT, "lien sur le fond de page"],
  ["primary", "surface", TEXT, "lien sur une carte"],
  ["primary", "surface-sunken", TEXT, "élément actif du menu"],
  ["primary", "primary-soft", TEXT, "texte sur un fond de sélection"],
  ["primary-fg", "primary", TEXT, "bouton principal"],
  ["primary-fg", "primary-hover", TEXT, "bouton principal survolé"],
  ["secondary-fg", "secondary", TEXT, "bouton secondaire"],
  ["secondary-fg", "secondary-hover", TEXT, "bouton secondaire survolé"],
  ["text", "secondary-soft", TEXT, "texte sur une mise en avant douce"],
  ["danger-solid-fg", "danger-solid", TEXT, "bouton destructif"],
  ["danger-solid-fg", "danger-solid-hover", TEXT, "bouton destructif survolé"],
  ["danger-solid", "surface", UI, "remplissage du bouton destructif"],
  ["success", "surface", TEXT, "texte de succès"],
  ["success", "success-soft", TEXT, "pastille de succès"],
  ["warning", "surface", TEXT, "texte d'avertissement"],
  ["warning", "warning-soft", TEXT, "pastille d'avertissement"],
  ["danger", "surface", TEXT, "texte d'erreur"],
  ["danger", "danger-soft", TEXT, "pastille de danger"],
  ["neutral", "surface", TEXT, "texte neutre"],
  ["neutral", "neutral-soft", TEXT, "pastille neutre"],
  ["border-input", "bg", UI, "contour d'un champ sur le fond de page"],
  ["border-input", "surface", UI, "contour d'un champ sur une carte"],
  ["border-input", "surface-raised", UI, "contour d'un champ dans une fenêtre"],
  ["ring", "bg", UI, "anneau de focus sur le fond de page"],
  ["ring", "surface", UI, "anneau de focus sur une carte"],
  ["primary", "surface-sunken", UI, "barre de progression sur son rail"],
  ["text-secondary", "surface-raised", TEXT, "description d'une fenêtre ou d'une notification"],
  ["bg", "text", TEXT, "texte d'une infobulle"],
  ["text", "neutral-soft", TEXT, "titre d'un bandeau d'information"],
  ["text", "success-soft", TEXT, "titre d'un bandeau de succès"],
  ["text", "warning-soft", TEXT, "titre d'un bandeau d'avertissement"],
  ["text", "danger-soft", TEXT, "titre d'un bandeau de danger"],
  ["text-secondary", "neutral-soft", TEXT, "texte d'un bandeau d'information"],
  ["text-secondary", "success-soft", TEXT, "texte d'un bandeau de succès"],
  ["text-secondary", "warning-soft", TEXT, "texte d'un bandeau d'avertissement"],
  ["text-secondary", "danger-soft", TEXT, "texte d'un bandeau de danger"],
  ["primary", "neutral-soft", UI, "icône d'un bandeau d'information"],
  ["surface", "success", TEXT, "pastille pleine (commande livrée)"],
  ["surface", "neutral", TEXT, "pastille neutre foncée (boutique bloquée)"],
  ["text", "primary-soft", TEXT, "ligne sélectionnée d'un tableau"],
  ["text-secondary", "surface-sunken", TEXT, "en-tête de tableau"],
  ["success", "surface-sunken", UI, "barre du temps restant (abonnement OK)"],
  ["warning", "surface-sunken", UI, "barre du temps restant (expiration proche)"],
  ["danger", "surface-sunken", UI, "barre du temps restant (expiration imminente)"],
];

/** Retire les commentaires CSS. */
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/**
 * Déclarations `--nom: valeur` des blocs simples (sans bloc imbriqué), par sélecteur exact.
 * @param {string} css
 * @returns {Map<string, Record<string, string>>}
 */
export function readBlocks(css) {
  /** @type {Map<string, Record<string, string>>} */
  const blocks = new Map();
  const rule = /([^{}]+)\{([^{}]*)\}/g;
  for (const [, rawSelector = "", body = ""] of stripComments(css).matchAll(rule)) {
    const selector = rawSelector.trim().replace(/\s+/g, " ");
    const declarations = blocks.get(selector) ?? {};
    for (const [, name = "", value = ""] of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
      declarations[name] = value.trim();
    }
    blocks.set(selector, declarations);
  }
  return blocks;
}

/** OKLCH → sRGB (composantes de 0 à 255, bornées), d'après les matrices de CSS Color 4. */
export function oklchToRgb(lightness, chroma, hueDegrees) {
  const hue = (hueDegrees * Math.PI) / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return linear.map((channel) => {
    const clamped = Math.min(1, Math.max(0, channel));
    const encoded = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
    return encoded * 255;
  });
}

/** Valeur d'un jeton → composantes sRGB ; `null` si ce n'est pas une couleur lisible. */
export function parseColor(value, tokens, seen = new Set()) {
  const reference = /^var\(--([\w-]+)\)$/.exec(value);
  if (reference) {
    const name = reference[1];
    if (seen.has(name) || !(name in tokens)) return null;
    return parseColor(tokens[name], tokens, new Set([...seen, name]));
  }
  if (value.startsWith("#")) {
    try {
      return parseHex(value);
    } catch {
      return null;
    }
  }
  const oklch = /^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(value);
  if (oklch) {
    return oklchToRgb(Number(oklch[1]) / 100, Number(oklch[2]), Number(oklch[3]));
  }
  return null;
}

/**
 * Jetons d'un thème : les blocs appliqués dans l'ordre de la cascade.
 * @param {Map<string, Record<string, string>>} blocks
 * @param {{ name: string, blocks: string[] }} theme
 * @returns {Record<string, string>}
 */
export function themeTokens(blocks, theme) {
  /** @type {Record<string, string>} */
  const tokens = {};
  for (const selector of theme.blocks) {
    const declarations = blocks.get(selector);
    if (!declarations) throw new Error(`Bloc absent de tokens.css : ${selector}`);
    Object.assign(tokens, declarations);
  }
  return tokens;
}

/**
 * Mesure toutes les paires dans tous les thèmes ; renvoie les lignes et les problèmes.
 * @param {string} css
 * @param {{ name: string, blocks: string[] }[]} [themes]
 * @param {Pair[]} [pairs]
 */
export function checkContrast(css, themes = THEMES, pairs = PAIRS) {
  const blocks = readBlocks(css);
  const rows = [];
  const problems = [];
  for (const theme of themes) {
    const tokens = themeTokens(blocks, theme);
    for (const [foreground, background, minimum, usage] of pairs) {
      const fg = foreground in tokens ? parseColor(tokens[foreground], tokens) : null;
      const bg = background in tokens ? parseColor(tokens[background], tokens) : null;
      if (!fg || !bg) {
        const missing = fg ? background : foreground;
        problems.push(`${theme.name} : jeton --${missing} absent ou illisible`);
        continue;
      }
      const ratio = contrastRatio(fg, bg);
      const ok = ratio >= minimum;
      rows.push({ theme: theme.name, foreground, background, ratio, minimum, usage, ok });
      if (!ok) {
        problems.push(
          `${theme.name} : --${foreground} sur --${background} = ${ratio.toFixed(2)} ` +
            `(minimum ${minimum}, ${usage})`,
        );
      }
    }
  }
  return { rows, problems };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const tokensFile = new URL("../src/design-system/tokens.css", import.meta.url);
  const { rows, problems } = checkContrast(readFileSync(tokensFile, "utf8"));
  if (process.argv.includes("--table")) {
    for (const row of rows) {
      console.warn(
        `${row.ok ? "ok " : "NON"} ${row.theme.padEnd(16)} ${`--${row.foreground}`.padEnd(18)} ` +
          `sur ${`--${row.background}`.padEnd(20)} ${row.ratio.toFixed(2).padStart(5)} ` +
          `(min ${row.minimum})  ${row.usage}`,
      );
    }
  }
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    console.error(`${problems.length} contraste(s) insuffisant(s).`);
    process.exit(1);
  }
  console.warn(
    `Contrastes des jetons conformes : ${rows.length} mesures sur ${THEMES.length} thèmes.`,
  );
}
