import "@testing-library/jest-dom/vitest";

import { cleanup, configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";

import { server } from "./server";

// Attente des `findBy*` et `waitFor` : 3 s au lieu de 1 s. Les fichiers de test tournent en
// parallèle ; sous cette charge, un écran à plusieurs étapes peut dépasser la seconde. Un test qui
// réussit n'attend que le temps nécessaire.
configure({ asyncUtilTimeout: 3000 });

// API simulée par MSW (06-strategie-de-tests.md §3) : démarrée une fois, réponses remplacées
// par un test annulées après lui, arrêtée à la fin. Une requête sans réponse simulée fait
// échouer le test : chaque appel à l'API doit être prévu (MSW 3 : `onUnhandledFrame`,
// anciennement `onUnhandledRequest`).
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// La suite ne concerne que les tests rendus dans jsdom : les tests d'outillage exécutés dans
// l'environnement Node (eslint-rules/, scripts/) n'ont pas de `window`.
const isBrowserLike = typeof window !== "undefined";

/** Aucune requête média ne correspond : clair, mouvements permis, écran étroit. */
function defaultMatchMedia(query: string): MediaQueryList {
  return {
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;
}

if (isBrowserLike) {
  // jsdom n'implémente pas matchMedia : préférence système « clair » par défaut. Un test qui
  // change la réponse (mouvements réduits, écran large) la voit remise à zéro après lui.
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation(defaultMatchMedia),
  });

  // jsdom n'implémente pas le défilement (ScrollRestoration du routeur l'appelle).
  Object.defineProperty(window, "scrollTo", { writable: true, value: vi.fn() });

  // Fonctions du navigateur absentes de jsdom, utilisées par les champs : défilement vers
  // l'option active (Combobox, Select de Radix UI), capture du pointeur (Radix UI, Sonner),
  // aperçu d'une image (FileDropzone).
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  Element.prototype.releasePointerCapture = vi.fn();
  Element.prototype.setPointerCapture = vi.fn();
  URL.createObjectURL = vi.fn(() => "blob:apercu");
  URL.revokeObjectURL = vi.fn();

  const { i18n, setMissingKeyListener } = await import("@/shared/i18n");
  const { resetApiClient } = await import("@/shared/api/client");
  const { queryClient } = await import("@/shared/api/queryClient");
  const { resetSession } = await import("@/shared/auth/session");
  const { resetRegisteredStores } = await import("@/shared/store/testReset");

  // Une clé de traduction introuvable fait échouer le test (06-strategie-de-tests.md §4).
  const missingKeys: string[] = [];
  setMissingKeyListener((language, namespace, key) => {
    missingKeys.push(`${language}:${namespace}:${key}`);
  });

  afterEach(async () => {
    // Retour au français sans mémoriser ce choix (le stockage est vidé après chaque test).
    await i18n.changeLanguage("fr");
    // Session et client HTTP remis à zéro : aucun jeton ni abonné ne passe d'un test à l'autre.
    resetSession();
    resetApiClient();
    queryClient.clear();
    // Panier et suivi des commandes (magasins Zustand) remis à vide (voir testReset.ts).
    resetRegisteredStores();
    if (missingKeys.length > 0) {
      const keys = missingKeys.splice(0).join(", ");
      throw new Error(`Clés de traduction manquantes : ${keys}`);
    }
  });
}

afterEach(() => {
  if (isBrowserLike) {
    cleanup();
    window.localStorage.clear();
    window.sessionStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    vi.mocked(window.matchMedia).mockImplementation(defaultMatchMedia);
  }
  vi.restoreAllMocks();
});
