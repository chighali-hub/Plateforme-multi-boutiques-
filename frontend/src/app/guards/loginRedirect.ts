/**
 * Où envoyer un visiteur arrivé (ou resté) sur une page réservée, selon la façon dont sa
 * session s'est terminée :
 * - boutique expirée ou bloquée → `/compte-expire` ou `/compte-bloque` (details gardés) ;
 * - déconnexion volontaire → page de connexion de l'espace ;
 * - sinon (jamais connecté, session expirée, autre onglet) → connexion avec `next`, et
 *   l'indication « session expirée » pour le message de la page de connexion (07 §4).
 */
import type { SessionEnd } from "@/shared/auth";
import { SHOP_LOCK_PATHS } from "@/shared/auth";
import { loginWithNext } from "@/shared/lib/safeRedirect";

/** État de navigation transmis à la page de connexion après une session expirée. */
export interface LoginNavigationState {
  sessionExpired?: boolean;
}

export interface Redirect {
  to: string;
  state?: LoginNavigationState;
}

export function loginRedirect(
  ended: SessionEnd | undefined,
  loginPath: string,
  currentPath: string,
): Redirect {
  if (ended?.reason === "shop-locked") return { to: SHOP_LOCK_PATHS[ended.lock.code] };
  if (ended?.reason === "logout") return { to: loginPath };
  const to = loginWithNext(loginPath, currentPath);
  return ended?.reason === "expired" ? { to, state: { sessionExpired: true } } : { to };
}
