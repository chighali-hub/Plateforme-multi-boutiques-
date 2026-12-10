import { describe, expect, it, vi } from "vitest";

import {
  applyThemePreference,
  readThemePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
} from "./theme";

describe("préférence de thème", () => {
  it("vaut « system » quand rien n'est mémorisé", () => {
    expect(readThemePreference()).toBe("system");
  });

  it("ignore une valeur mémorisée inconnue", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "violet");
    expect(readThemePreference()).toBe("system");
  });

  it("suit la préférence du système quand le choix est « system »", () => {
    vi.mocked(window.matchMedia).mockReturnValueOnce({ matches: true } as MediaQueryList);
    expect(resolveTheme("system")).toBe("dark");
    expect(resolveTheme("system")).toBe("light");
  });

  it("mémorise le choix et pose data-theme sur <html>", () => {
    expect(applyThemePreference("dark")).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(readThemePreference()).toBe("dark");
  });

  it("efface la mémoire quand on revient au thème du système", () => {
    applyThemePreference("dark");
    expect(applyThemePreference("system")).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("fonctionne même si le stockage est indisponible", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("stockage bloqué");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("stockage bloqué");
    });
    expect(applyThemePreference("light")).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(readThemePreference()).toBe("system");
  });
});
