import { afterEach, describe, expect, it, vi } from "vitest";

import {
  applyThemePreference,
  changeThemePreference,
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

describe("changeThemePreference (révélation circulaire, 09 §5)", () => {
  type StartViewTransition = (update: () => void) => { finished: Promise<void> };
  const root = document.documentElement;

  /** View Transitions API simulée : la mise à jour est appliquée tout de suite. */
  function stubViewTransition(finished: Promise<void> = Promise.resolve()) {
    const start = vi.fn<StartViewTransition>((update) => {
      update();
      return { finished };
    });
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: start,
    });
    return start;
  }

  afterEach(() => {
    Reflect.deleteProperty(document, "startViewTransition");
    root.style.removeProperty("--theme-origin-x");
    root.style.removeProperty("--theme-origin-y");
  });

  it("applique directement le thème sans View Transitions API", () => {
    root.setAttribute("data-theme", "light");
    changeThemePreference("dark", { x: 10, y: 20 });
    expect(root).toHaveAttribute("data-theme", "dark");
    expect(root).not.toHaveAttribute("data-theme-transition");
    expect(root.style.getPropertyValue("--theme-origin-x")).toBe("");
  });

  it("révèle le nouveau thème depuis le bouton, puis retire le marqueur", async () => {
    root.setAttribute("data-theme", "light");
    const start = stubViewTransition();
    changeThemePreference("dark", { x: 120.4, y: 30.6 });
    expect(start).toHaveBeenCalledOnce();
    expect(root).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(root.style.getPropertyValue("--theme-origin-x")).toBe("120px");
    expect(root.style.getPropertyValue("--theme-origin-y")).toBe("31px");
    expect(root).toHaveAttribute("data-theme-transition");
    await vi.waitFor(() => expect(root).not.toHaveAttribute("data-theme-transition"));
  });

  it("retire aussi le marqueur quand la transition est interrompue", async () => {
    root.setAttribute("data-theme", "dark");
    stubViewTransition(Promise.reject(new Error("transition sautée")));
    changeThemePreference("light");
    expect(root).toHaveAttribute("data-theme", "light");
    expect(root.style.getPropertyValue("--theme-origin-x")).toBe("");
    await vi.waitFor(() => expect(root).not.toHaveAttribute("data-theme-transition"));
  });

  it("ne lance pas de transition si le thème affiché ne change pas", () => {
    root.setAttribute("data-theme", "light");
    const start = stubViewTransition();
    changeThemePreference("light");
    changeThemePreference("system");
    expect(start).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("respecte « réduire les animations »", () => {
    root.setAttribute("data-theme", "light");
    const start = stubViewTransition();
    // Seul appel à matchMedia pour un thème explicite : la préférence de mouvement.
    vi.mocked(window.matchMedia).mockReturnValueOnce({ matches: true } as MediaQueryList);
    changeThemePreference("dark");
    expect(start).not.toHaveBeenCalled();
    expect(root).toHaveAttribute("data-theme", "dark");
  });
});
