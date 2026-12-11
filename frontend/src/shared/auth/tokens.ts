/**
 * Jetons JWT (docs/Documentation-frontend/07-integration-api.md §4, 08-securite.md §2) :
 * `access` en mémoire uniquement ; `refresh` dans `localStorage` (`pmb:auth:refresh`),
 * relu à chaque usage pour suivre les rotations faites par un autre onglet.
 */
export const REFRESH_STORAGE_KEY = "pmb:auth:refresh";

export interface TokenPair {
  access: string;
  refresh: string;
}

let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function readRefreshToken(): string | null {
  try {
    return window.localStorage.getItem(REFRESH_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function storeTokens(tokens: TokenPair): void {
  accessToken = tokens.access;
  try {
    window.localStorage.setItem(REFRESH_STORAGE_KEY, tokens.refresh);
  } catch {
    // Stockage indisponible (navigation privée stricte) : la session dure jusqu'au rechargement.
  }
}

export function clearTokens(): void {
  accessToken = null;
  try {
    window.localStorage.removeItem(REFRESH_STORAGE_KEY);
  } catch {
    // Rien à effacer.
  }
}
