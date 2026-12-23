/**
 * Clés TanStack Query centralisées (docs/Documentation-frontend/07-integration-api.md §3),
 * pour invalider précisément après une modification.
 */
export const qk = {
  publicShops: (params: object) => ["public", "shops", params] as const,
  /** La réponse est traduite : la langue fait partie de la clé. */
  publicShop: (slug: string, lang: string) => ["public", "shop", slug, { lang }] as const,
  /** Produits d'une boutique : filtres et langue font partie de la clé (07 §3). */
  publicShopProducts: (slug: string, params: object) =>
    ["public", "shop", slug, "products", params] as const,
  /** Fiche d'un produit : la langue fait partie de la clé. */
  publicProduct: (slug: string, id: number, lang: string) =>
    ["public", "shop", slug, "product", id, { lang }] as const,
  /**
   * Devis d'un panier : le contenu (produits et quantités) et la langue font partie de la clé,
   * un changement de panier recalcule le devis (phase 7). Les clés sont hachées en profondeur
   * par TanStack Query : l'identité de `items` n'importe pas.
   */
  cartQuote: (
    slug: string,
    items: readonly { product_id: number; quantity: number }[],
    lang: string,
  ) => ["public", "shop", slug, "cart-quote", { items, lang }] as const,
  /** Suivi de commandes : les couples (téléphone, références) font partie de la clé (phase 7). */
  trackOrders: (groups: readonly { phone: string; references: readonly string[] }[]) =>
    ["public", "orders", "track", { groups }] as const,
  platformInfo: () => ["public", "platform-info"] as const,
  shopMe: () => ["shop", "me"] as const,
  shopProducts: (params: object) => ["shop", "products", params] as const,
  shopOrders: (params: object) => ["shop", "orders", params] as const,
  shopDashboard: (month?: string) => ["shop", "dashboard", month ?? "current"] as const,
  notificationsCount: () => ["notifications", "unread-count"] as const,
  adminShops: (params: object) => ["admin", "shops", params] as const,
};
