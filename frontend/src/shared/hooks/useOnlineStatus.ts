import { useSyncExternalStore } from "react";

/**
 * L'API a répondu alors que le navigateur se dit déconnecté. `navigator.onLine` peut se tromper :
 * site ouvert sur la machine sans Wi-Fi, certains VPN. Remis à zéro à chaque événement réseau.
 */
let apiReachable = false;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function onNetworkEvent(): void {
  apiReachable = false;
  notify();
}

function subscribe(onChange: () => void): () => void {
  if (listeners.size === 0) {
    window.addEventListener("online", onNetworkEvent);
    window.addEventListener("offline", onNetworkEvent);
  }
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
    if (listeners.size > 0) return;
    window.removeEventListener("online", onNetworkEvent);
    window.removeEventListener("offline", onNetworkEvent);
  };
}

/** L'API vient de répondre : on est connecté, quoi qu'en dise le navigateur. */
export function confirmOnline(): void {
  apiReachable = true;
  notify();
}

/**
 * Vrai tant que le navigateur se dit connecté (`navigator.onLine`, événements `online` et
 * `offline`), ou que l'API a répondu depuis (`confirmOnline`). Sans `window`, `true`.
 */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine || apiReachable,
    () => true,
  );
}
