import { describe, expect, it } from "vitest";

import { displayPhone } from "./displayPhone";

describe("displayPhone", () => {
  it.each([
    ["22334455", "+222 22 33 44 55"],
    ["+222 36 12 34 56", "+222 36 12 34 56"],
    ["٣٦١٢٣٤٥٦", "+222 36 12 34 56"],
  ])("%s → « %s », isolé de gauche à droite", (input, shown) => {
    expect(displayPhone(input)).toBe(`⁦${shown}⁩`);
  });

  it("numéro non reconnu : affiché tel quel", () => {
    expect(displayPhone("+33 6 12 34 56 78")).toBe("⁦+33 6 12 34 56 78⁩");
  });
});
