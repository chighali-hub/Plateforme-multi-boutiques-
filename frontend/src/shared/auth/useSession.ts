import { useEffect, useSyncExternalStore } from "react";

import {
  getSessionState,
  onSessionEvent,
  type SessionEvent,
  type SessionState,
  subscribeSession,
} from "./session";

/** État de la session, mis à jour à chaque connexion, déconnexion ou rechargement de l'utilisateur. */
export function useSession(): SessionState {
  return useSyncExternalStore(subscribeSession, getSessionState, getSessionState);
}

/** Écoute les événements de session (déconnexion, boutique bloquée) le temps du montage. */
export function useSessionEvents(listener: (event: SessionEvent) => void): void {
  useEffect(() => onSessionEvent(listener), [listener]);
}
