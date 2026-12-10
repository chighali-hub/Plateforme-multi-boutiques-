/**
 * Boutique expirée ou bloquée (03-pages-et-parcours.md §3.3 et §4.1) : les `details` de
 * l'erreur (date d'expiration, WhatsApp de l'administrateur) sont gardés dans
 * `sessionStorage` pour les pages `/compte-expire` et `/compte-bloque`, même après un
 * rechargement de l'onglet.
 */
import type { ApiError } from "@/shared/api/errors";

export const SHOP_LOCK_STORAGE_KEY = "pmb:shop-lock";

export type ShopLockCode = "SHOP_EXPIRED" | "SHOP_BLOCKED";

export interface ShopLockDetails {
  expired_at?: string;
  admin_whatsapp?: string;
  whatsapp_url?: string;
}

export interface ShopLock {
  code: ShopLockCode;
  details: ShopLockDetails;
}

export const SHOP_LOCK_PATHS: Record<ShopLockCode, string> = {
  SHOP_EXPIRED: "/compte-expire",
  SHOP_BLOCKED: "/compte-bloque",
};

export function isShopLockCode(value: unknown): value is ShopLockCode {
  return value === "SHOP_EXPIRED" || value === "SHOP_BLOCKED";
}

/** Ne garde que les champs attendus, de type texte. */
function pickDetails(details: Record<string, unknown>): ShopLockDetails {
  const picked: ShopLockDetails = {};
  for (const key of ["expired_at", "admin_whatsapp", "whatsapp_url"] as const) {
    const value = details[key];
    if (typeof value === "string") picked[key] = value;
  }
  return picked;
}

export function shopLockFromError(error: ApiError): ShopLock | null {
  if (!isShopLockCode(error.code)) return null;
  return { code: error.code, details: pickDetails(error.details) };
}

export function storeShopLock(lock: ShopLock): void {
  try {
    window.sessionStorage.setItem(SHOP_LOCK_STORAGE_KEY, JSON.stringify(lock));
  } catch {
    // Stockage indisponible : la page s'affiche sans les coordonnées.
  }
}

export function readShopLock(): ShopLock | null {
  try {
    const raw = window.sessionStorage.getItem(SHOP_LOCK_STORAGE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { code, details } = value as { code?: unknown; details?: unknown };
    if (!isShopLockCode(code)) return null;
    const safeDetails =
      typeof details === "object" && details !== null
        ? pickDetails(details as Record<string, unknown>)
        : {};
    return { code, details: safeDetails };
  } catch {
    return null;
  }
}

export function clearShopLock(): void {
  try {
    window.sessionStorage.removeItem(SHOP_LOCK_STORAGE_KEY);
  } catch {
    // Rien à effacer.
  }
}
