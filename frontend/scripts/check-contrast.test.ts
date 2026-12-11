// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  checkContrast,
  oklchToRgb,
  PAIRS,
  parseColor,
  readBlocks,
  TEXT,
  themeTokens,
  THEMES,
  UI,
} from "./check-contrast.mjs";

const tokensCss = readFileSync(new URL("../src/design-system/tokens.css", import.meta.url), "utf8");

/** Feuille minimale : quatre blocs, deux jetons. */
function sheet({
  text = "#1f2933",
  adminText = "oklch(21.3% 0.004 264)",
  darkAdminSurface = "oklch(23% 0.007 258)",
} = {}) {
  return `
    /* commentaire { ignoré } */
    :root { --text: ${text}; --surface: #ffffff; }
    [data-theme="dark"] { --text: #e8eeea; --surface: #121c18; }
    [data-space="admin"] { --text: ${adminText}; --surface: var(--white); --white: #fff; }
    [data-theme="dark"]   [data-space="admin"] { --text: oklch(93.6% 0.005 258); --surface: ${darkAdminSurface}; }
  `;
}

const ONE_PAIR: [string, string, number, string][] = [["text", "surface", TEXT, "texte"]];

describe("check-contrast : jetons de tokens.css", () => {
  it("tous les thèmes atteignent leurs seuils (09 §2.3 et §23)", () => {
    const { rows, problems } = checkContrast(tokensCss);
    expect(problems).toEqual([]);
    expect(rows).toHaveLength(THEMES.length * PAIRS.length);
  });

  it("retrouve les rapports publiés pour le thème Registre (09 §23)", () => {
    const { rows } = checkContrast(tokensCss);
    const ratio = (theme: string, fg: string, bg: string) =>
      rows.find((row) => row.theme === theme && row.foreground === fg && row.background === bg)
        ?.ratio;
    expect(ratio("Registre clair", "text", "surface")).toBeCloseTo(17.59, 1);
    expect(ratio("Registre sombre", "text", "surface")).toBeCloseTo(14.01, 1);
    expect(ratio("Registre clair", "primary-fg", "primary")).toBeCloseTo(8.54, 1);
    expect(ratio("Registre sombre", "primary-fg", "primary")).toBeCloseTo(6.23, 1);
    expect(ratio("Registre clair", "border-input", "surface")).toBeCloseTo(3.43, 1);
    expect(ratio("Registre sombre", "danger-solid-fg", "danger-solid")).toBeCloseTo(5.11, 1);
  });

  it("le thème Registre sombre hérite des jetons du sombre et du Registre clair", () => {
    const blocks = readBlocks(tokensCss);
    const registreDark = themeTokens(blocks, THEMES[3]!);
    // Défini seulement dans [data-space="admin"] : valable aussi en sombre.
    expect(registreDark["danger-solid-fg"]).toBe("#ffffff");
    // Redéfini dans le bloc Registre sombre.
    expect(registreDark["danger-solid"]).toBe("#c43f33");
  });
});

describe("check-contrast : lecture des couleurs", () => {
  it("convertit l'OKLCH en sRGB (blanc, noir, accent du Registre)", () => {
    expect(oklchToRgb(1, 0, 0).map(Math.round)).toEqual([255, 255, 255]);
    expect(oklchToRgb(0, 0, 0).map(Math.round)).toEqual([0, 0, 0]);
    // oklch(42.1% 0.123 259) ≈ #1E4B8F (09 §14).
    const [red, green, blue] = oklchToRgb(0.421, 0.123, 259).map(Math.round);
    expect(Math.abs(red! - 0x1e)).toBeLessThanOrEqual(1);
    expect(Math.abs(green! - 0x4b)).toBeLessThanOrEqual(1);
    expect(Math.abs(blue! - 0x8f)).toBeLessThanOrEqual(1);
  });

  it("suit les références var() et refuse ce qui n'est pas une couleur", () => {
    const tokens = { a: "var(--b)", b: "#000", loop: "var(--loop)", ghost: "var(--absent)" };
    expect(parseColor("var(--a)", tokens)).toEqual([0, 0, 0]);
    expect(parseColor("var(--loop)", tokens)).toBeNull();
    expect(parseColor("var(--ghost)", tokens)).toBeNull();
    expect(parseColor("#12", tokens)).toBeNull();
    expect(parseColor("rgb(0 0 0)", tokens)).toBeNull();
    expect(parseColor("1.4s", tokens)).toBeNull();
  });
});

describe("check-contrast : échecs détectés", () => {
  it("accepte une feuille conforme", () => {
    expect(checkContrast(sheet(), THEMES, ONE_PAIR).problems).toEqual([]);
  });

  it("signale une valeur changée sous le seuil, avec le thème et l'usage", () => {
    const { problems } = checkContrast(sheet({ text: "#aaaaaa" }), THEMES, ONE_PAIR);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(
      /^Oasis clair : --text sur --surface = 2\.\d\d \(minimum 4.5, texte\)$/,
    );
  });

  it("vérifie le Registre sombre avec ses propres valeurs", () => {
    const { problems } = checkContrast(
      sheet({ darkAdminSurface: "oklch(90% 0 0)" }),
      THEMES,
      ONE_PAIR,
    );
    expect(problems).toEqual([expect.stringMatching(/^Registre sombre : --text sur --surface/)]);
  });

  it("signale un jeton absent ou illisible", () => {
    const { problems } = checkContrast(sheet({ adminText: "bleu" }), THEMES, [
      ["text", "surface", TEXT, "texte"],
      ["text", "absent", UI, "x"],
    ]);
    expect(problems).toContain("Registre clair : jeton --text absent ou illisible");
    expect(problems).toContain("Oasis clair : jeton --absent absent ou illisible");
  });

  it("signale un bloc de thème absent", () => {
    expect(() => checkContrast(":root { --text: #000; }")).toThrow(
      'Bloc absent de tokens.css : [data-theme="dark"]',
    );
  });
});
