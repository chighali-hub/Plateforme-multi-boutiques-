import { describe, expect, it, vi } from "vitest";

import {
  applyDocumentLanguage,
  detectBrowserLanguage,
  detectLanguage,
  directionOf,
  isLanguage,
  LANGUAGE_STORAGE_KEY,
  readStoredLanguage,
  storeLanguage,
} from "./language";

describe("langue de l'interface", () => {
  it("reconnaît uniquement le français et l'arabe", () => {
    expect(isLanguage("fr")).toBe(true);
    expect(isLanguage("ar")).toBe(true);
    expect(isLanguage("en")).toBe(false);
    expect(isLanguage(null)).toBe(false);
  });

  it("mémorise la préférence dans pmb:lang", () => {
    storeLanguage("ar");
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("ar");
    expect(readStoredLanguage()).toBe("ar");
  });

  it("ignore une préférence mémorisée invalide", () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");
    expect(readStoredLanguage()).toBeNull();
  });

  it("reste utilisable quand le stockage est indisponible", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("stockage refusé");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("stockage refusé");
    });
    expect(() => storeLanguage("ar")).not.toThrow();
    expect(readStoredLanguage()).toBeNull();
  });

  it("prend la première langue prise en charge du navigateur", () => {
    expect(detectBrowserLanguage(["en-US", "ar-MR", "fr"])).toBe("ar");
    expect(detectBrowserLanguage(["FR-fr"])).toBe("fr");
    expect(detectBrowserLanguage(["en", "es"])).toBeNull();
  });

  it("choisit préférence mémorisée, puis navigateur, puis français", () => {
    const languages = vi.spyOn(Navigator.prototype, "languages", "get");
    languages.mockReturnValue(["en-GB"]);
    expect(detectLanguage()).toBe("fr");
    languages.mockReturnValue(["ar"]);
    expect(detectLanguage()).toBe("ar");
    storeLanguage("fr");
    expect(detectLanguage()).toBe("fr");
  });

  it("pose lang et dir sur <html> (RTL en arabe)", () => {
    expect(directionOf("ar")).toBe("rtl");
    applyDocumentLanguage("ar");
    expect(document.documentElement).toHaveAttribute("lang", "ar");
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    applyDocumentLanguage("fr");
    expect(document.documentElement).toHaveAttribute("lang", "fr");
    expect(document.documentElement).toHaveAttribute("dir", "ltr");
  });
});
