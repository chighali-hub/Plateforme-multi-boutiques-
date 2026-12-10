import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";

import { server } from "./server";

// API simulée par MSW (06-strategie-de-tests.md §3) : démarrée une fois,
// réponses remplacées par un test annulées après lui, arrêtée à la fin.
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// La suite suivante ne concerne que les tests rendus dans jsdom : les tests d'outillage
// exécutés dans l'environnement Node (eslint-rules/) n'ont pas de `window`.
const isBrowserLike = typeof window !== "undefined";

if (isBrowserLike) {
  // jsdom n'implémente pas matchMedia : préférence système « clair » par défaut.
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

afterEach(() => {
  if (isBrowserLike) {
    cleanup();
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  }
  vi.restoreAllMocks();
});
