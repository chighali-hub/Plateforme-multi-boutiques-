import { describe, expect, it } from "vitest";

import {
  contrastRatio,
  darken,
  DARK_TEXT,
  ensureContrast,
  LIGHT_TEXT,
  normalizeHexColor,
  parseHex,
  readableOn,
  relativeLuminance,
  shopCardPalette,
  toHex,
} from "./color";

describe("parseHex et toHex", () => {
  it("lit les formes courte et longue, sans tenir compte de la casse", () => {
    expect(parseHex("#047857")).toEqual([4, 120, 87]);
    expect(parseHex("#FFF")).toEqual([255, 255, 255]);
    expect(parseHex(" #d4a52a ")).toEqual([212, 165, 42]);
  });

  it("refuse une valeur qui n'est pas une couleur hexadécimale", () => {
    for (const value of ["047857", "#04785", "#GGGGGG", "red", "", "#0478577"]) {
      expect(() => parseHex(value)).toThrow(RangeError);
    }
  });

  it("écrit #RRGGBB en majuscules, composantes arrondies et bornées", () => {
    expect(toHex([4, 120, 87])).toBe("#047857");
    expect(toHex([4.4, 119.6, 300])).toBe("#0478FF");
    expect(toHex([-3, 0, 0])).toBe("#000000");
  });
});

describe("relativeLuminance et contrastRatio", () => {
  it("vaut 0 pour le noir et 1 pour le blanc", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 10);
  });

  it("retrouve les rapports mesurés de 09 §2.3", () => {
    expect(contrastRatio("#1F2933", "#FFFFFF")).toBeCloseTo(14.76, 1);
    expect(contrastRatio("#FFFFFF", "#047857")).toBeCloseTo(5.48, 1);
    expect(contrastRatio("#FFFFFF", "#059669")).toBeCloseTo(3.77, 1);
    expect(contrastRatio("#1F2933", "#D4A52A")).toBeCloseTo(6.47, 1);
    expect(contrastRatio("#FFFFFF", "#D4A52A")).toBeCloseTo(2.28, 1);
    expect(contrastRatio("#0B1310", "#34D399")).toBeCloseTo(9.8, 1);
  });

  it("ne dépend pas de l'ordre des couleurs et accepte des composantes", () => {
    expect(contrastRatio("#047857", "#FFFFFF")).toBe(contrastRatio("#FFFFFF", "#047857"));
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 10);
  });
});

describe("readableOn", () => {
  it("met du blanc sur une couleur foncée", () => {
    expect(readableOn("#047857")).toBe(LIGHT_TEXT);
    expect(readableOn("#064E3B")).toBe(LIGHT_TEXT);
    expect(readableOn("#1E4B8F")).toBe(LIGHT_TEXT);
    expect(readableOn("#000000")).toBe(LIGHT_TEXT);
  });

  it("met #1F2933 sur une couleur claire, jamais du blanc sur l'or", () => {
    expect(readableOn("#D4A52A")).toBe(DARK_TEXT);
    expect(readableOn("#FDF8EB")).toBe(DARK_TEXT);
    expect(readableOn("#FFFF00")).toBe(DARK_TEXT);
    expect(readableOn("#FFFFFF")).toBe(DARK_TEXT);
  });

  it("choisit le meilleur des deux textes près de la limite", () => {
    // #767676 : blanc 4,54, #1F2933 3,25 → blanc.
    expect(readableOn("#767676")).toBe(LIGHT_TEXT);
    // #8A8A8A : blanc 3,45, #1F2933 4,28 → sombre.
    expect(readableOn("#8A8A8A")).toBe(DARK_TEXT);
  });
});

describe("ensureContrast", () => {
  it("garde une couleur qui atteint déjà 4,5 (en #RRGGBB majuscules)", () => {
    expect(ensureContrast("#047857")).toBe("#047857");
    expect(ensureContrast("#d4a52a")).toBe("#D4A52A");
    expect(ensureContrast("#fff")).toBe("#FFFFFF");
    expect(ensureContrast("#000000")).toBe("#000000");
  });

  it("assombrit une couleur intermédiaire jusqu'à 4,5 avec un texte blanc", () => {
    // L'émeraude du cahier des charges : blanc 3,77 et #1F2933 3,89, insuffisants.
    const result = ensureContrast("#059669");
    expect(result).not.toBe("#059669");
    expect(readableOn(result)).toBe(LIGHT_TEXT);
    expect(contrastRatio(LIGHT_TEXT, result)).toBeGreaterThanOrEqual(4.5);
    // Deux pas de 5 % (× 0,90) ; un seul pas (× 0,95 = #058F63) ne suffisait pas : la couleur
    // n'est pas plus sombre que nécessaire.
    expect(result).toBe("#05875F");
    expect(contrastRatio(LIGHT_TEXT, "#058F63")).toBeLessThan(4.5);
    expect(contrastRatio(DARK_TEXT, "#058F63")).toBeLessThan(4.5);
  });

  it("traite les couleurs vives difficiles (rouge, bleu clair, gris moyen)", () => {
    for (const color of ["#FF0000", "#3B82F6", "#808080", "#E11D48", "#10B981"]) {
      const result = ensureContrast(color);
      expect(contrastRatio(readableOn(result), result)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("respecte un seuil plus exigeant (AAA, 7:1)", () => {
    const result = ensureContrast("#047857", 7);
    expect(contrastRatio(readableOn(result), result)).toBeGreaterThanOrEqual(7);
    expect(result).not.toBe("#047857");
  });

  it("renvoie le noir pour un seuil impossible à atteindre", () => {
    expect(ensureContrast("#047857", 22)).toBe("#000000");
  });

  it("refuse une couleur invalide", () => {
    expect(() => ensureContrast("vert")).toThrow(RangeError);
    expect(() => readableOn("#12")).toThrow(RangeError);
  });
});

describe("normalizeHexColor (règles du backend)", () => {
  it("met en majuscules et retire les espaces", () => {
    expect(normalizeHexColor(" #047857 ")).toBe("#047857");
    expect(normalizeHexColor("#d4a52a")).toBe("#D4A52A");
  });

  it("refuse la forme courte et tout autre format", () => {
    for (const value of ["#FFF", "047857", "#0478571", "vert", "", "#GGGGGG"]) {
      expect(normalizeHexColor(value)).toBeNull();
    }
  });
});

describe("darken et shopCardPalette (ShopCard, 09 §9.2)", () => {
  it("assombrit chaque composante", () => {
    expect(darken("#FFFFFF", 0.12)).toBe("#E0E0E0");
    expect(darken("#7C2D5B", 0)).toBe("#7C2D5B");
    expect(darken("#7C2D5B", 2)).toBe("#000000");
  });

  it.each([
    ["très claire", "#FFFDF5", DARK_TEXT],
    ["jaune pâle", "#FACC15", DARK_TEXT],
    ["très foncée", "#0A0A0A", LIGHT_TEXT],
    ["bleu nuit", "#0B1320", LIGHT_TEXT],
    ["prune", "#7C2D5B", LIGHT_TEXT],
  ])("couleur %s : texte lisible sur tout le dégradé, couleur gardée", (_name, hex, text) => {
    const palette = shopCardPalette(hex);
    expect(palette.from).toBe(hex);
    expect(palette.to).toBe(darken(hex, 0.12));
    expect(palette.text).toBe(text);
    expect(contrastRatio(palette.text, palette.from)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.text, palette.to)).toBeGreaterThanOrEqual(4.5);
  });

  it("couleur moyenne : dégradé assombri jusqu'au contraste", () => {
    const palette = shopCardPalette("#808080");
    expect(palette.from).not.toBe("#808080");
    expect(palette.text).toBe(LIGHT_TEXT);
    expect(contrastRatio(palette.text, palette.from)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.text, palette.to)).toBeGreaterThanOrEqual(4.5);
  });

  it("refuse une couleur invalide", () => {
    expect(() => shopCardPalette("rouge")).toThrow(RangeError);
  });
});
