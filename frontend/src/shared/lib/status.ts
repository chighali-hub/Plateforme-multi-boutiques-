/**
 * Dictionnaire des états (décision Q8 : libellés communs dans `src/shared/`), un seul pour le
 * badge et pour toute phrase qui nomme un état (09 §16).
 *
 * - Libellés : clés `status.*` de l'espace de noms `common` (FR et AR).
 * - Tonalités : 09 §2.6 dans les espaces Oasis, 09 §16 dans l'espace administrateur. Elles
 *   diffèrent pour deux états : une boutique expirée est « danger à contour » dans Oasis mais
 *   neutre dans l'admin (état normal de la vie d'une boutique) ; une boutique bloquée est
 *   « neutre foncé » dans Oasis mais danger dans l'admin.
 */
import type { components } from "@/shared/api/schema";

type Schemas = components["schemas"];

export type OrderStatus = Schemas["OrderStatusEnum"];
export type ShopStatus = Schemas["StateEnum"];
/** `UNAVAILABLE` : produit dont `is_available` vaut `false` (09 §16). */
export type ProductStatus = Schemas["ProductStatusEnum"] | "UNAVAILABLE";

/** Tonalités du badge. `*-solid` : fond plein ; `danger-outline` : contour seul. */
export type StatusTone =
  | "neutral"
  | "neutral-solid"
  | "primary"
  | "success"
  | "success-solid"
  | "warning"
  | "danger"
  | "danger-outline";

/** Tonalités du thème Registre : fond doux et texte de la tonalité (09 §15). */
export type AdminStatusTone = "neutral" | "success" | "warning" | "danger";

/** Clés de traduction des états dans `common`. */
export type StatusLabelKey =
  | `status.order.${OrderStatus}`
  | `status.shop.${ShopStatus}`
  | "status.shop.expiring"
  | `status.product.${ProductStatus}`;

export interface StatusEntry {
  labelKey: StatusLabelKey;
  tone: StatusTone;
  adminTone: AdminStatusTone;
}

export const ORDER_STATUSES: Record<OrderStatus, StatusEntry> = {
  SUBMITTED: { labelKey: "status.order.SUBMITTED", tone: "warning", adminTone: "warning" },
  CONFIRMED: { labelKey: "status.order.CONFIRMED", tone: "primary", adminTone: "neutral" },
  DELIVERED: { labelKey: "status.order.DELIVERED", tone: "success-solid", adminTone: "success" },
  REJECTED: { labelKey: "status.order.REJECTED", tone: "danger", adminTone: "danger" },
};

export const SHOP_STATUSES: Record<ShopStatus, StatusEntry> = {
  ONBOARDING: { labelKey: "status.shop.ONBOARDING", tone: "neutral", adminTone: "neutral" },
  PENDING: { labelKey: "status.shop.PENDING", tone: "warning", adminTone: "warning" },
  ACTIVE: { labelKey: "status.shop.ACTIVE", tone: "success", adminTone: "success" },
  REJECTED: { labelKey: "status.shop.REJECTED", tone: "danger", adminTone: "danger" },
  EXPIRED: { labelKey: "status.shop.EXPIRED", tone: "danger-outline", adminTone: "neutral" },
  BLOCKED: { labelKey: "status.shop.BLOCKED", tone: "neutral-solid", adminTone: "danger" },
};

/** Boutique active qui expire dans 7 jours ou moins (09 §16) : « Expire dans 3 j ». */
export const SHOP_EXPIRING: StatusEntry = {
  labelKey: "status.shop.expiring",
  tone: "warning",
  adminTone: "warning",
};

/** Seuil de `days_left` à partir duquel une boutique active est signalée (09 §16). */
export const EXPIRING_DAYS = 7;

export const PRODUCT_STATUSES: Record<ProductStatus, StatusEntry> = {
  DRAFT: { labelKey: "status.product.DRAFT", tone: "neutral", adminTone: "neutral" },
  PUBLISHED: { labelKey: "status.product.PUBLISHED", tone: "success", adminTone: "success" },
  UNAVAILABLE: { labelKey: "status.product.UNAVAILABLE", tone: "neutral", adminTone: "neutral" },
};

/**
 * État d'un produit à afficher : « Indisponible » l'emporte sur « Publié » (09 §16), jamais sur
 * « Brouillon » : la boutique doit voir que le produit n'est pas encore publié.
 */
export function productStatusOf(product: {
  status: Schemas["ProductStatusEnum"];
  is_available: boolean;
}): ProductStatus {
  return product.status === "PUBLISHED" && !product.is_available ? "UNAVAILABLE" : product.status;
}

/** Entrée d'une boutique, avec « Expire dans N j » si elle est active et proche de l'expiration. */
export function shopStatusEntry(status: ShopStatus, daysLeft?: number | null): StatusEntry {
  if (status === "ACTIVE" && daysLeft != null && daysLeft <= EXPIRING_DAYS) return SHOP_EXPIRING;
  return SHOP_STATUSES[status];
}
