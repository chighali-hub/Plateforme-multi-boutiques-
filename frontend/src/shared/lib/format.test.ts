import { describe, expect, it } from "vitest";

import { formatDate, formatMoney, formatNumber, formatPercent, intlLocale, toDate } from "./format";

// Espaces produites par Intl : insécable fine (groupes de chiffres) et insécable
// (avant « MRU »). Marques de direction de l'arabe : RLM (U+200F) et LRM (U+200E).
const THIN = " ";
const NBSP = " ";
const RLM = "‏";
const LRM = "‎";
const ARABIC_INDIC_DIGITS = /[٠-٩۰-۹]/;

describe("intlLocale", () => {
  it("utilise les conventions mauritaniennes", () => {
    expect(intlLocale("fr")).toBe("fr-MR");
    expect(intlLocale("ar")).toBe("ar-MR");
  });
});

describe("formatMoney", () => {
  it("écrit « 2 500 MRU » en français, avec des espaces insécables", () => {
    expect(formatMoney(2500, "fr")).toBe(`2${THIN}500${NBSP}MRU`);
  });

  it("garde les chiffres latins en arabe, suivis de MRU", () => {
    const value = formatMoney(2500, "ar");
    expect(value).toBe(`2${THIN}500${NBSP}MRU`);
    expect(value).not.toMatch(ARABIC_INDIC_DIGITS);
  });

  it("accepte la chaîne décimale de l'API et garde au plus deux décimales", () => {
    expect(formatMoney("2500.00", "fr")).toBe(`2${THIN}500${NBSP}MRU`);
    expect(formatMoney("1234.5", "fr")).toBe(`1${THIN}234,5${NBSP}MRU`);
    expect(formatMoney(1234.567, "ar")).toBe(`1${THIN}234,57${NBSP}MRU`);
    expect(formatMoney(0, "fr")).toBe(`0${NBSP}MRU`);
  });

  it("refuse un montant qui n'est pas un nombre", () => {
    for (const value of ["", "  ", "abc", Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => formatMoney(value, "fr")).toThrow(RangeError);
    }
  });
});

describe("formatNumber et formatPercent", () => {
  it("groupe les milliers par une espace dans les deux langues, en chiffres latins", () => {
    expect(formatNumber(1234567.891, "fr")).toBe(`1${THIN}234${THIN}567,89`);
    expect(formatNumber(1234567.891, "ar")).toBe(`1${THIN}234${THIN}567,89`);
    expect(formatNumber(280, "ar", { maximumFractionDigits: 0 })).toBe("280");
  });

  it("ne laisse pas une option remplacer les chiffres latins", () => {
    expect(formatNumber(42, "ar", { numberingSystem: "arab" })).toBe("42");
  });

  it("écrit un pourcentage entier", () => {
    expect(formatPercent(0.4, "fr")).toBe(`40${NBSP}%`);
    expect(formatPercent(0.456, "ar")).toBe(`46${LRM}%${LRM}`);
    expect(formatPercent(1, "fr")).toBe(`100${NBSP}%`);
  });
});

describe("formatDate", () => {
  const instant = "2026-12-11T14:05:00Z";

  it("écrit jour/mois/année par défaut", () => {
    expect(formatDate(instant, "fr", "date", "UTC")).toBe("11/12/2026");
    expect(formatDate(instant, "ar", "date", "UTC")).toBe(`11${RLM}/12${RLM}/2026`);
  });

  it("écrit le mois en toutes lettres, chiffres latins en arabe", () => {
    expect(formatDate(instant, "fr", "long", "UTC")).toBe("11 décembre 2026");
    const arabic = formatDate(instant, "ar", "long", "UTC");
    expect(arabic).toMatch(/^11 .+ 2026$/);
    expect(arabic).not.toMatch(ARABIC_INDIC_DIGITS);
  });

  it("affiche l'heure sur 24 heures dans les deux langues", () => {
    expect(formatDate(instant, "fr", "dateTime", "UTC")).toBe("11 déc. 2026, 14:05");
    expect(formatDate(instant, "fr", "time", "UTC")).toBe("14:05");
    expect(formatDate(instant, "ar", "time", "UTC")).toBe("14:05");
    expect(formatDate(instant, "ar", "dateTime", "UTC")).toContain("14:05");
  });

  it("suit le fuseau demandé", () => {
    expect(formatDate("2026-12-31T23:30:00Z", "fr", "date", "UTC")).toBe("31/12/2026");
    expect(formatDate("2026-12-31T23:30:00Z", "fr", "date", "Africa/Lagos")).toBe("01/01/2027");
  });

  it("accepte une Date, un horodatage ou une chaîne ISO", () => {
    const date = new Date(instant);
    expect(formatDate(date, "fr", "date", "UTC")).toBe("11/12/2026");
    expect(formatDate(date.getTime(), "fr", "date", "UTC")).toBe("11/12/2026");
    expect(toDate(instant)).toEqual(date);
  });

  it("refuse une date invalide", () => {
    expect(() => formatDate("pas une date", "fr")).toThrow(RangeError);
    expect(() => toDate(Number.NaN)).toThrow(RangeError);
  });
});
