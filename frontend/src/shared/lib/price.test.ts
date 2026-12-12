import { describe, expect, it } from "vitest";

import { formatNumber } from "./format";
import { parsePrice, PRICE_MAX } from "./price";

describe("parsePrice", () => {
  it.each([
    ["2500", 2500],
    ["2 500", 2500],
    ["2 500", 2500],
    ["1", 1],
    ["100000000", PRICE_MAX],
    ["٢٥٠٠", 2500],
  ])("accepte %s", (input, value) => {
    expect(parsePrice(input)).toEqual({ ok: true, value });
  });

  it.each(["2500.5", "2,5", "2.500", "-3", "12a", "1e3"])("refuse %s : pas un entier", (input) => {
    expect(parsePrice(input)).toEqual({ ok: false, problem: "notInteger" });
  });

  it.each(["0", "100000001", "99999999999999999999"])("refuse %s : hors limites", (input) => {
    expect(parsePrice(input)).toEqual({ ok: false, problem: "outOfRange" });
  });

  it("signale un champ vide et respecte des limites propres", () => {
    expect(parsePrice("  ")).toEqual({ ok: false, problem: "empty" });
    expect(parsePrice("0", { min: 0 })).toEqual({ ok: true, value: 0 });
    expect(parsePrice("11", { max: 10 })).toEqual({ ok: false, problem: "outOfRange" });
  });

  it.each(["fr", "ar"] as const)("accepte un prix tel que le site l'affiche (%s)", (language) => {
    for (const amount of [2500, 125_000, PRICE_MAX]) {
      expect(parsePrice(formatNumber(amount, language))).toEqual({ ok: true, value: amount });
    }
  });
});
