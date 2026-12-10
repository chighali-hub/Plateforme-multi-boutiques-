/**
 * Préfixes des espaces (03-pages-et-parcours.md §1). Le préfixe de l'espace administrateur est
 * privé et configurable (`VITE_ADMIN_BASE_PATH`, défaut `/espace-admin`).
 */
export const SHOP_BASE_PATH = "/espace-boutique";
export const DEFAULT_ADMIN_BASE_PATH = "/espace-admin";

/** `/x/y/` → `/x/y` ; une valeur vide, `/` ou contenant des caractères inattendus → défaut. */
export function normalizeBasePath(value: string | undefined): string {
  const trimmed = (value ?? "").trim().replace(/\/+$/, "");
  if (!/^(\/[A-Za-z0-9._~-]+)+$/.test(trimmed)) return DEFAULT_ADMIN_BASE_PATH;
  return trimmed;
}

export const ADMIN_BASE_PATH = normalizeBasePath(import.meta.env.VITE_ADMIN_BASE_PATH);

function join(base: string, sub: string): string {
  const clean = sub.replace(/^\/+/, "");
  return clean ? `${base}/${clean}` : base;
}

export function shopPath(sub = ""): string {
  return join(SHOP_BASE_PATH, sub);
}

export function adminPath(sub = ""): string {
  return join(ADMIN_BASE_PATH, sub);
}

export const SHOP_LOGIN_PATH = "/connexion";
export const ADMIN_LOGIN_PATH = adminPath("connexion");

/** Vrai si `pathname` est dans l'espace (préfixe exact, pas `/espace-boutiques`). */
export function isWithin(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}
