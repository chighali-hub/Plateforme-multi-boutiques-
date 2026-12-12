/**
 * Préférence de thème (clair, sombre, système), mémorisée dans localStorage.
 * Le thème initial est appliqué avant le premier affichage par public/theme-init.js ;
 * ce module gère les changements faits ensuite par l'utilisateur.
 * Voir docs/Documentation-frontend/09-systeme-de-design.md §5.
 */
export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "pmb:theme";

export function readThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference !== "system") return preference;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyThemePreference(preference: ThemePreference): ResolvedTheme {
  try {
    if (preference === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Stockage indisponible (navigation privée) : le thème s'applique sans être mémorisé.
  }
  const resolved = resolveTheme(preference);
  document.documentElement.setAttribute("data-theme", resolved);
  return resolved;
}

/** Point de départ de la révélation circulaire, en pixels dans la fenêtre. */
export interface ThemeOrigin {
  x: number;
  y: number;
}

/**
 * Applique une préférence choisie par l'utilisateur, avec la transition de 09 §5 : quand le
 * navigateur offre la View Transitions API et que l'utilisateur n'a pas demandé de réduire les
 * animations, la nouvelle apparence se révèle en cercle depuis `origin` (le bouton cliqué).
 * L'animation est déclarée dans tokens.css ; le thème Registre la supprime (09 §22).
 * Sans changement visible (même thème résolu), le thème s'applique sans transition.
 */
export function changeThemePreference(preference: ThemePreference, origin?: ThemeOrigin): void {
  const root = document.documentElement;
  const unchanged = root.getAttribute("data-theme") === resolveTheme(preference);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (unchanged || reduceMotion || typeof document.startViewTransition !== "function") {
    applyThemePreference(preference);
    return;
  }
  if (origin) {
    root.style.setProperty("--theme-origin-x", `${Math.round(origin.x)}px`);
    root.style.setProperty("--theme-origin-y", `${Math.round(origin.y)}px`);
  }
  root.setAttribute("data-theme-transition", "");
  const transition = document.startViewTransition(() => {
    applyThemePreference(preference);
  });
  const cleanUp = () => root.removeAttribute("data-theme-transition");
  void transition.finished.then(cleanUp, cleanUp);
}
