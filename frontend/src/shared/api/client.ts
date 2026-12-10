/**
 * Client HTTP unique de l'application (docs/Documentation-frontend/07-integration-api.md §3).
 *
 * - `Accept-Language` suit la langue de l'interface ;
 * - `Authorization: Bearer <access>` est ajouté quand une session existe ;
 * - `401 TOKEN_INVALID` / `AUTHENTICATION_REQUIRED` : rafraîchissement du jeton (un seul pour
 *   toutes les requêtes simultanées, géré par la session) puis requête rejouée UNE seule fois ;
 * - `403 SHOP_EXPIRED` / `SHOP_BLOCKED` et `SHOP_STATE_FORBIDDEN` : traitement global ;
 * - toute erreur est convertie en `ApiError`.
 *
 * Le client ne connaît pas la session : elle s'y branche avec `configureApiClient`
 * (src/shared/auth/session.ts), ce qui évite une dépendance circulaire.
 */
import axios, { isAxiosError } from "axios";

import { currentLanguage } from "@/shared/i18n";

import { type ApiError, toApiError } from "./errors";

export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Ne pas rafraîchir le jeton sur un 401 (connexion, rafraîchissement lui-même). */
    skipAuthRefresh?: boolean;
    /** Ne pas envoyer le jeton (endpoints publics d'authentification). */
    skipAuthHeader?: boolean;
    /** Requête déjà rejouée après un rafraîchissement : elle ne l'est pas une seconde fois. */
    authRetried?: boolean;
  }
}

export interface ApiClientHooks {
  getAccessToken: () => string | null;
  /** Vrai si un rafraîchissement est possible (jeton `refresh` présent). */
  canRefresh: () => boolean;
  /** Rafraîchit le jeton `access` ; rejette une `ApiError` en cas d'échec. */
  refreshAccessToken: () => Promise<void>;
  onShopLocked: (error: ApiError) => void;
  onStateForbidden: (error: ApiError) => void;
}

let hooks: Partial<ApiClientHooks> = {};

export function configureApiClient(next: Partial<ApiClientHooks>): void {
  hooks = { ...hooks, ...next };
}

/** Débranche la session du client (tests). */
export function resetApiClient(): void {
  hooks = {};
}

export const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use((config) => {
  config.headers.set("Accept-Language", currentLanguage());
  const token = config.skipAuthHeader ? null : (hooks.getAccessToken?.() ?? null);
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  else config.headers.delete("Authorization");
  return config;
});

const REFRESHABLE_CODES = new Set(["TOKEN_INVALID", "AUTHENTICATION_REQUIRED"]);

api.interceptors.response.use(undefined, async (rawError: unknown) => {
  const error = toApiError(rawError);
  const config = isAxiosError(rawError) ? rawError.config : undefined;

  const mayRefresh =
    config !== undefined &&
    error.status === 401 &&
    REFRESHABLE_CODES.has(error.code) &&
    !config.skipAuthRefresh &&
    !config.authRetried &&
    hooks.refreshAccessToken !== undefined &&
    (hooks.canRefresh?.() ?? false);

  if (mayRefresh) {
    config.authRetried = true;
    await hooks.refreshAccessToken?.();
    return api.request(config);
  }

  if (error.status === 403 && (error.code === "SHOP_EXPIRED" || error.code === "SHOP_BLOCKED")) {
    hooks.onShopLocked?.(error);
  } else if (error.status === 403 && error.code === "SHOP_STATE_FORBIDDEN") {
    hooks.onStateForbidden?.(error);
  }
  throw error;
});
