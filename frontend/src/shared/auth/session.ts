/**
 * Session (docs/Documentation-frontend/07-integration-api.md §4).
 *
 * - Démarrage : `refresh` stocké → `POST /auth/token/refresh/` → `GET /auth/me/`.
 * - Rafraîchissement UNIQUE : toutes les requêtes en `401` attendent la même promesse
 *   (le backend invalide l'ancien `refresh` dès son premier usage).
 * - Échec du rafraîchissement (`401`) : session vidée, événement `logged-out` (`expired`).
 * - `403 SHOP_EXPIRED` / `SHOP_BLOCKED` (n'importe quelle requête, rafraîchissement compris) :
 *   session vidée, `details` gardés (shopLock.ts), événement `shop-locked`.
 * - `403 SHOP_STATE_FORBIDDEN` : `GET /auth/me/` rechargé ; les gardes redirigent selon l'état.
 * - Déconnexion : `POST /auth/logout/` tenté, puis session TOUJOURS vidée.
 * - Onglets : l'événement `storage` sur `pmb:auth:refresh` propage connexion et déconnexion.
 *
 * Les événements sont gardés tant que personne ne les écoute (le routeur s'abonne après le
 * démarrage) : une redirection n'est jamais perdue.
 */
import { configureApiClient } from "@/shared/api/client";
import { ApiError, toApiError } from "@/shared/api/errors";
import { apiGet, apiPost } from "@/shared/api/http";
import { queryClient } from "@/shared/api/queryClient";
import type { components } from "@/shared/api/schema";

import { type ShopLock, shopLockFromError, storeShopLock } from "./shopLock";
import type { User } from "./shopState";
import {
  clearTokens,
  getAccessToken,
  readRefreshToken,
  REFRESH_STORAGE_KEY,
  storeTokens,
  type TokenPair,
} from "./tokens";

export type SessionStatus = "loading" | "anonymous" | "authenticated";

/** Comment la dernière session s'est terminée : les gardes en déduisent la redirection. */
export type SessionEnd = { reason: LogoutReason } | { reason: "shop-locked"; lock: ShopLock };

export interface SessionState {
  status: SessionStatus;
  user: User | null;
  /** Présent après la fin d'une session ouverte dans cet onglet. */
  ended?: SessionEnd;
}

export type LogoutReason = "logout" | "expired" | "other-tab";

export type SessionEvent =
  | { type: "logged-out"; reason: LogoutReason; role: User["role"] | null }
  | { type: "shop-locked"; lock: ShopLock };

export type Credentials = components["schemas"]["LoginRequest"];
export type Tokens = components["schemas"]["Tokens"];

const PUBLIC_AUTH = { skipAuthRefresh: true, skipAuthHeader: true } as const;

let state: SessionState = { status: "loading", user: null };
const stateListeners = new Set<() => void>();
const eventListeners = new Set<(event: SessionEvent) => void>();
let pendingEvents: SessionEvent[] = [];

function setState(next: SessionState): void {
  state = next;
  for (const listener of stateListeners) listener();
}

function emit(event: SessionEvent): void {
  if (eventListeners.size === 0) {
    pendingEvents.push(event);
    return;
  }
  for (const listener of eventListeners) listener(event);
}

export function getSessionState(): SessionState {
  return state;
}

export function subscribeSession(listener: () => void): () => void {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

/** S'abonne aux événements ; reçoit d'abord ceux survenus sans abonné. */
export function onSessionEvent(listener: (event: SessionEvent) => void): () => void {
  eventListeners.add(listener);
  const pending = pendingEvents;
  pendingEvents = [];
  for (const event of pending) listener(event);
  return () => eventListeners.delete(listener);
}

/** Vide la session locale : jetons, cache des requêtes, utilisateur. */
function clearLocalSession(ended: SessionEnd): User["role"] | null {
  const role = state.user?.role ?? null;
  clearTokens();
  queryClient.clear();
  setState({ status: "anonymous", user: null, ended });
  return role;
}

export function endSession(reason: LogoutReason): void {
  const wasOpen = state.status === "authenticated" || readRefreshToken() !== null;
  const role = clearLocalSession({ reason });
  if (wasOpen) emit({ type: "logged-out", reason, role });
}

/** Ouvre une session avec des jetons reçus (connexion, code e-mail, changement de mot de passe). */
export function startSession(tokens: Tokens): User {
  storeTokens(tokens);
  setState({ status: "authenticated", user: tokens.user });
  return tokens.user;
}

// --- Rafraîchissement unique -------------------------------------------------------------

let refreshing: Promise<void> | null = null;

async function requestNewTokens(refresh: string): Promise<TokenPair> {
  return apiPost("/auth/token/refresh/", { refresh }, PUBLIC_AUTH);
}

async function runRefresh(): Promise<void> {
  const used = readRefreshToken();
  if (!used) throw new ApiError({ status: 401, code: "TOKEN_INVALID" });
  try {
    storeTokens(await requestNewTokens(used));
  } catch (caught) {
    const error = toApiError(caught);
    // Un autre onglet a pu faire tourner le jeton entre-temps : on réessaie avec le nouveau.
    const current = readRefreshToken();
    if (error.status === 401 && current && current !== used) {
      storeTokens(await requestNewTokens(current));
      return;
    }
    throw error;
  }
}

/** Rafraîchit le jeton `access` ; un seul appel réseau pour tous les appelants simultanés. */
export function refreshTokens(): Promise<void> {
  refreshing ??= runRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Rafraîchissement demandé par le client HTTP : un `401` termine la session. */
async function refreshForClient(): Promise<void> {
  try {
    await refreshTokens();
  } catch (caught) {
    const error = toApiError(caught);
    if (error.status === 401) endSession("expired");
    throw error;
  }
}

// --- Démarrage, utilisateur ---------------------------------------------------------------

let loadingUser: Promise<User> | null = null;

/** Recharge l'utilisateur (`GET /auth/me/`), une seule requête à la fois. */
export function reloadUser(): Promise<User> {
  loadingUser ??= apiGet("/auth/me/")
    .then((user) => {
      if (getAccessToken() !== null) setState({ status: "authenticated", user });
      return user;
    })
    .finally(() => {
      loadingUser = null;
    });
  return loadingUser;
}

let bootstrapping: Promise<void> | null = null;

/** Démarrage : rétablit la session depuis le `refresh` stocké, s'il existe. */
export function bootstrapSession(): Promise<void> {
  bootstrapping ??= runBootstrap().finally(() => {
    bootstrapping = null;
  });
  return bootstrapping;
}

async function runBootstrap(): Promise<void> {
  if (!readRefreshToken()) {
    setState({ status: "anonymous", user: null });
    return;
  }
  setState({ status: "loading", user: null });
  try {
    await refreshForClient();
    await reloadUser();
  } catch {
    // 401 : session déjà vidée. 403 boutique : traité par handleShopLocked. Réseau ou 5xx :
    // le jeton est gardé pour le prochain chargement, le visiteur est traité comme anonyme.
    if (state.status === "loading") setState({ status: "anonymous", user: null });
  }
}

// --- Connexion, déconnexion ---------------------------------------------------------------

export async function loginShop(credentials: Credentials): Promise<User> {
  return startSession(await apiPost("/auth/shop/login/", credentials, PUBLIC_AUTH));
}

export async function loginAdmin(credentials: Credentials): Promise<User> {
  return startSession(await apiPost("/auth/admin/login/", credentials, PUBLIC_AUTH));
}

/**
 * Déconnexion : `POST /auth/logout/` avec le `refresh` courant. Si le jeton `access` a
 * expiré, il est d'abord rafraîchi par le mécanisme commun, et l'appel est refait avec le
 * NOUVEAU `refresh` (l'ancien est invalidé par la rotation). La session locale est vidée
 * quel que soit le résultat.
 */
export async function logout(): Promise<void> {
  const send = () => {
    const refresh = readRefreshToken();
    if (!refresh) return Promise.resolve(undefined);
    return apiPost("/auth/logout/", { refresh }, { skipAuthRefresh: true });
  };
  try {
    try {
      await send();
    } catch (caught) {
      const error = toApiError(caught);
      if (error.status !== 401 || !readRefreshToken()) throw error;
      await refreshTokens();
      await send();
    }
  } catch {
    // Échec côté serveur : le jeton expirera de lui-même ; la session locale est vidée.
  } finally {
    endSession("logout");
  }
}

// --- Erreurs globales ---------------------------------------------------------------------

export function handleShopLocked(error: ApiError): void {
  const lock = shopLockFromError(error);
  if (!lock) return;
  storeShopLock(lock);
  clearLocalSession({ reason: "shop-locked", lock });
  emit({ type: "shop-locked", lock });
}

export function handleStateForbidden(): void {
  void reloadUser().catch(() => undefined);
}

// --- Branchement ------------------------------------------------------------------------

function onStorage(event: StorageEvent): void {
  if (event.key !== REFRESH_STORAGE_KEY && event.key !== null) return;
  const refresh = readRefreshToken();
  if (!refresh && state.status === "authenticated") {
    endSession("other-tab");
  } else if (refresh && state.status === "anonymous") {
    void bootstrapSession();
  }
}

/** Branche la session sur le client HTTP et sur les autres onglets. Renvoie le débranchement. */
export function installSession(): () => void {
  configureApiClient({
    getAccessToken,
    canRefresh: () => readRefreshToken() !== null,
    refreshAccessToken: refreshForClient,
    onShopLocked: handleShopLocked,
    onStateForbidden: handleStateForbidden,
  });
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

/** Remet le module à zéro (tests). */
export function resetSession(): void {
  clearTokens();
  state = { status: "loading", user: null };
  stateListeners.clear();
  eventListeners.clear();
  pendingEvents = [];
  refreshing = null;
  loadingUser = null;
  bootstrapping = null;
}
