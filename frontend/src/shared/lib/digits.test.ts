import { describe, expect, it } from "vitest";

import { toLatinDigits } from "./digits";

describe("toLatinDigits", () => {
  it("convertit les chiffres arabes-indiens et persans, garde le reste", () => {
    expect(toLatinDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789");
    expect(toLatinDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789");
    expect(toLatinDigits("+222 ٣٦ 12")).toBe("+222 36 12");
    expect(toLatinDigits("abc")).toBe("abc");
  });
});
