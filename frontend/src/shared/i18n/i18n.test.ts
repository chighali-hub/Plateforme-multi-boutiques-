import { afterEach, describe, expect, it, vi } from "vitest";

import {
  changeLanguage,
  currentLanguage,
  i18n,
  registerNamespaceLoaders,
  setMissingKeyListener,
} from "./i18n";
import { LANGUAGE_STORAGE_KEY } from "./language";

describe("traductions", () => {
  afterEach(async () => {
    await changeLanguage("fr");
  });

  it("traduit les textes communs en français et en arabe", async () => {
    expect(i18n.t("nav.login")).toBe("Se connecter");
    await changeLanguage("ar");
    expect(i18n.t("nav.login")).toBe("تسجيل الدخول");
    expect(i18n.t("errors:THROTTLED", { retry_after: 42 })).toBe(
      "محاولات كثيرة. أعد المحاولة بعد 42 ثانية.",
    );
  });

  it("bascule le document en RTL et mémorise le choix", async () => {
    await changeLanguage("ar");
    expect(currentLanguage()).toBe("ar");
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(document.documentElement).toHaveAttribute("lang", "ar");
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("ar");
    await changeLanguage("fr");
    expect(document.documentElement).toHaveAttribute("dir", "ltr");
  });

  it("charge à la demande l'espace de noms d'une fonctionnalité", async () => {
    const loader = vi.fn(async (language: string) => ({
      title: language === "ar" ? "عنوان" : "Titre",
    }));
    registerNamespaceLoaders({ "test-feature": loader });
    await i18n.loadNamespaces("test-feature");
    expect(i18n.getResource("fr", "test-feature", "title")).toBe("Titre");
    expect(loader).toHaveBeenCalledWith("fr");
  });

  it("signale une clé de traduction manquante", () => {
    const listener = vi.fn();
    const testListener = setMissingKeyListener(listener);
    try {
      i18n.t("cle.inexistante" as never);
    } finally {
      // Remet l'écouteur des tests (src/test/setup.ts).
      setMissingKeyListener(testListener);
    }
    expect(listener).toHaveBeenCalledWith("fr", "common", "cle.inexistante");
  });
});
