import { describe, expect, it } from "vitest";

import { formatPhone, normalizePhone, telHref } from "./phone";

describe("normalizePhone (règles du backend)", () => {
  it.each([
    ["+222 36 12 34 56", "36123456"],
    ["0022236123456", "36123456"],
    ["36123456", "36123456"],
    ["22-12.34(56)", "22123456"],
    [" 46 12 34 56 ", "46123456"],
    ["٣٦١٢٣٤٥٦", "36123456"],
  ])("accepte %s → %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each([
    "56123456", // commence par 5
    "16123456",
    "3612345", // 7 chiffres
    "361234567", // 9 chiffres
    "+221 36 12 34 56", // autre pays
    "222 36 12 34 56", // préfixe sans + ni 00
    "36a23456",
    "",
  ])("refuse %s", (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe("formatPhone", () => {
  it("groupe par paires", () => {
    expect(formatPhone("36123456")).toBe("36 12 34 56");
  });
});

describe("telHref", () => {
  it("lien d'appel international", () => {
    expect(telHref("36123456")).toBe("tel:+22236123456");
  });
});
