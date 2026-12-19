/**
 * Panier du client, un par boutique (03-pages-et-parcours.md §2.5, phase 7). Magasin Zustand
 * persisté dans `localStorage` sous `pmb:cart:v1` : le panier survit à un rechargement et à la
 * navigation entre les pages. On n'y garde que l'essentiel — `product_id` et `quantity` — ; le nom,
 * le prix et la miniature viennent toujours du **devis** recalculé côté serveur (`useCartQuote`),
 * jamais d'une copie locale qui pourrait être périmée (08-securite.md §3).
 *
 * Lecture réactive : les sélecteurs `useCart*`. Écriture : l'objet impératif `cart`, appelable
 * depuis un gestionnaire d'événement sans enfreindre les règles des hooks.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { registerStoreReset } from "@/shared/store/testReset";

/** Ligne du panier local : seulement le produit et sa quantité (le reste vient du devis). */
export interface CartLine {
  product_id: number;
  quantity: number;
}

/** Limites du devis (schéma `CartRequest`) : au plus 50 lignes, quantité de 1 à 99. */
export const CART_MAX_LINES = 50;
export const CART_MAX_QUANTITY = 99;

interface CartState {
  byShop: Record<string, CartLine[]>;
  add: (slug: string, productId: number, quantity?: number) => void;
  setQuantity: (slug: string, productId: number, quantity: number) => void;
  remove: (slug: string, productId: number) => void;
  removeMany: (slug: string, productIds: readonly number[]) => void;
  clear: (slug: string) => void;
}

/** Tableau vide stable : un sélecteur qui le renvoie ne provoque pas de nouveau rendu. */
const EMPTY: readonly CartLine[] = [];

const clampQuantity = (quantity: number): number =>
  Math.max(0, Math.min(CART_MAX_QUANTITY, Math.trunc(quantity)));

/** Remplace les lignes d'une boutique (en retirant l'entrée si elle devient vide). */
function withLines(
  byShop: Record<string, CartLine[]>,
  slug: string,
  lines: CartLine[],
): Record<string, CartLine[]> {
  if (lines.length === 0) {
    const rest = { ...byShop };
    delete rest[slug];
    return rest;
  }
  return { ...byShop, [slug]: lines };
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      byShop: {},

      add: (slug, productId, quantity = 1) =>
        set((state) => {
          const lines = state.byShop[slug] ?? [];
          const existing = lines.find((line) => line.product_id === productId);
          if (existing) {
            const next = lines.map((line) =>
              line.product_id === productId
                ? { ...line, quantity: clampQuantity(line.quantity + quantity) }
                : line,
            );
            return { byShop: withLines(state.byShop, slug, next) };
          }
          // Nouvelle ligne : on respecte la limite de 50 lignes du devis.
          if (lines.length >= CART_MAX_LINES) return state;
          const added = clampQuantity(quantity);
          if (added === 0) return state;
          return {
            byShop: withLines(state.byShop, slug, [
              ...lines,
              { product_id: productId, quantity: added },
            ]),
          };
        }),

      setQuantity: (slug, productId, quantity) =>
        set((state) => {
          const value = clampQuantity(quantity);
          const lines = state.byShop[slug] ?? [];
          const next =
            value === 0
              ? lines.filter((line) => line.product_id !== productId)
              : lines.map((line) =>
                  line.product_id === productId ? { ...line, quantity: value } : line,
                );
          return { byShop: withLines(state.byShop, slug, next) };
        }),

      remove: (slug, productId) =>
        set((state) => ({
          byShop: withLines(
            state.byShop,
            slug,
            (state.byShop[slug] ?? []).filter((line) => line.product_id !== productId),
          ),
        })),

      removeMany: (slug, productIds) =>
        set((state) => {
          const drop = new Set(productIds);
          return {
            byShop: withLines(
              state.byShop,
              slug,
              (state.byShop[slug] ?? []).filter((line) => !drop.has(line.product_id)),
            ),
          };
        }),

      clear: (slug) => set((state) => ({ byShop: withLines(state.byShop, slug, []) })),
    }),
    { name: "pmb:cart:v1", version: 1, partialize: (state) => ({ byShop: state.byShop }) },
  ),
);

// Les tests repartent d'un panier vide (le stockage est vidé en parallèle, voir setup.ts).
registerStoreReset(() => useCartStore.setState({ byShop: {} }));

/** Lignes du panier d'une boutique (référence stable tant que le panier ne change pas). */
export function useCartLines(slug: string): readonly CartLine[] {
  return useCartStore((state) => state.byShop[slug] ?? EMPTY);
}

/** Nombre total d'articles du panier d'une boutique (somme des quantités). */
export function useCartCount(slug: string): number {
  return useCartStore((state) =>
    (state.byShop[slug] ?? EMPTY).reduce((total, line) => total + line.quantity, 0),
  );
}

/** Quantité d'un produit dans le panier de sa boutique (0 s'il n'y est pas). */
export function useCartQuantity(slug: string, productId: number): number {
  return useCartStore(
    (state) =>
      (state.byShop[slug] ?? EMPTY).find((line) => line.product_id === productId)?.quantity ?? 0,
  );
}

/**
 * Actions impératives du panier, utilisables dans un gestionnaire d'événement ou un effet.
 * Les actions Zustand ont une référence stable : on passe par `getState` pour ne pas imposer
 * d'appeler un hook.
 */
export const cart = {
  add: (slug: string, productId: number, quantity?: number) =>
    useCartStore.getState().add(slug, productId, quantity),
  setQuantity: (slug: string, productId: number, quantity: number) =>
    useCartStore.getState().setQuantity(slug, productId, quantity),
  remove: (slug: string, productId: number) => useCartStore.getState().remove(slug, productId),
  removeMany: (slug: string, productIds: readonly number[]) =>
    useCartStore.getState().removeMany(slug, productIds),
  clear: (slug: string) => useCartStore.getState().clear(slug),
  linesOf: (slug: string): CartLine[] => [...(useCartStore.getState().byShop[slug] ?? [])],
};
