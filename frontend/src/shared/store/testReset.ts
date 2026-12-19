/**
 * Remise à zéro des magasins persistants (Zustand) entre les tests.
 *
 * Un magasin Zustand est un singleton de module : son état en mémoire survit à un
 * `localStorage.clear()` et passerait d'un test à l'autre. Chaque magasin enregistre ici sa
 * fonction de remise à zéro ; `src/test/setup.ts` les appelle toutes après chaque test, pour que
 * le panier et le suivi des commandes repartent vides (06-strategie-de-tests.md §2).
 *
 * Hors test, `registerStoreReset` ne coûte qu'un ajout dans un ensemble : la liste n'est parcourue
 * que par `resetRegisteredStores`, jamais appelée en production.
 */
const resets = new Set<() => void>();

/** Déclare comment remettre un magasin à son état initial (appelée à la création du magasin). */
export function registerStoreReset(reset: () => void): void {
  resets.add(reset);
}

/** Remet tous les magasins enregistrés à zéro (tests seulement). */
export function resetRegisteredStores(): void {
  for (const reset of resets) reset();
}
