import { useEffect, useSyncExternalStore } from "react";

/**
 * Titre de l'onglet tiré des données (nom d'une boutique, d'un produit) : il remplace le titre
 * générique de la route (« Boutique ») une fois les données chargées.
 *
 * `depth` départage des pages imbriquées affichées ensemble : la fiche produit (2), ouverte en
 * fenêtre, l'emporte sur la boutique (1) restée derrière elle ; à sa fermeture, le nom de la
 * boutique revient. Le titre est retiré quand la page disparaît.
 */
const titles = new Map<number, string>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function currentTitle(): string | null {
  if (titles.size === 0) return null;
  return titles.get(Math.max(...titles.keys())) ?? null;
}

/** Donne un titre d'onglet à la page tant qu'elle est affichée (`undefined` : titre de la route). */
export function useDynamicPageTitle(title: string | undefined, depth = 1): void {
  useEffect(() => {
    if (!title) return;
    titles.set(depth, title);
    notify();
    return () => {
      if (titles.get(depth) === title) titles.delete(depth);
      notify();
    };
  }, [title, depth]);
}

/** Titre fourni par la page affichée, ou `null`. */
export function useDynamicTitleValue(): string | null {
  return useSyncExternalStore(subscribe, currentTitle, () => null);
}
