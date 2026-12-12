import { useSyncExternalStore } from "react";

/**
 * Vrai tant que la requête média correspond (`"(min-width: 48rem)"`), mis à jour quand la
 * fenêtre change. Sans `window` (rendu serveur), `false`.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
