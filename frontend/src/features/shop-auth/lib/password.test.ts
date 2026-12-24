import { describe, expect, it } from "vitest";

import { passwordProblems, passwordStrength } from "./password";

describe("règles du mot de passe (RG-06)", () => {
  it("signale les problèmes connus avant l'envoi", () => {
    expect(passwordProblems("court")).toEqual(["tooShort"]);
    expect(passwordProblems("12345678")).toEqual(["onlyDigits"]);
    expect(passwordProblems("aicha2026!", "aicha@example.com")).toEqual(["likeEmail"]);
    expect(passwordProblems("Melhfa#Bleue2026", "aicha@example.com")).toEqual([]);
  });

  it("robustesse : faible, moyenne, élevée", () => {
    expect(passwordStrength("12345678")).toBe("weak");
    expect(passwordStrength("melhfabl")).toBe("weak");
    expect(passwordStrength("melhfabl1")).toBe("medium");
    expect(passwordStrength("Melhfa#Bleue2026")).toBe("strong");
  });
});
