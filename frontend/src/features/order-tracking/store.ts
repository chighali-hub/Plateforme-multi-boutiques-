/**
 * Commandes que ce navigateur suit (03-pages-et-parcours.md §2.7-2.8, phase 7). Magasin Zustand
 * persisté sous `pmb:orders:v1` : après une commande, on y garde la **référence** et le **téléphone**
 * (le couple exigé par l'API de suivi, RG-49), plus le dernier statut connu pour repérer un
 * changement. Aucune donnée sensible : juste de quoi réinterroger `POST /public/orders/track/`.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { registerStoreReset } from "@/shared/store/testReset";

import type { OrderStatus } from "./types";

/** Une commande suivie : référence, téléphone du client, dernier statut connu (ou `null`). */
export interface TrackedRef {
  reference: string;
  phone: string;
  status: OrderStatus | null;
}

interface TrackingState {
  orders: TrackedRef[];
  track: (reference: string, phone: string) => void;
  untrack: (reference: string) => void;
  setStatus: (reference: string, status: OrderStatus) => void;
}

const EMPTY: readonly TrackedRef[] = [];

export const useTrackingStore = create<TrackingState>()(
  persist(
    (set) => ({
      orders: [],

      track: (reference, phone) =>
        set((state) =>
          state.orders.some((order) => order.reference === reference)
            ? state
            : { orders: [{ reference, phone, status: null }, ...state.orders] },
        ),

      untrack: (reference) =>
        set((state) => ({ orders: state.orders.filter((order) => order.reference !== reference) })),

      setStatus: (reference, status) =>
        set((state) => {
          const order = state.orders.find((item) => item.reference === reference);
          if (!order || order.status === status) return state;
          return {
            orders: state.orders.map((item) =>
              item.reference === reference ? { ...item, status } : item,
            ),
          };
        }),
    }),
    { name: "pmb:orders:v1", version: 1, partialize: (state) => ({ orders: state.orders }) },
  ),
);

registerStoreReset(() => useTrackingStore.setState({ orders: [] }));

/** Commandes suivies (référence stable tant que la liste ne change pas). */
export function useTrackedRefs(): readonly TrackedRef[] {
  return useTrackingStore((state) => state.orders ?? EMPTY);
}

/** Nombre de commandes suivies (pastille de la cloche d'en-tête). */
export function useTrackedCount(): number {
  return useTrackingStore((state) => (state.orders ?? EMPTY).length);
}

/** Actions impératives du suivi, appelables hors d'un composant (confirmation, effet de sondage). */
export const tracking = {
  track: (reference: string, phone: string) => useTrackingStore.getState().track(reference, phone),
  untrack: (reference: string) => useTrackingStore.getState().untrack(reference),
  setStatus: (reference: string, status: OrderStatus) =>
    useTrackingStore.getState().setStatus(reference, status),
  statusOf: (reference: string): OrderStatus | null =>
    useTrackingStore.getState().orders.find((order) => order.reference === reference)?.status ??
    null,
  list: (): TrackedRef[] => [...useTrackingStore.getState().orders],
};
