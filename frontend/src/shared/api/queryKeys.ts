/**
 * Clés TanStack Query centralisées (docs/Documentation-frontend/07-integration-api.md §3),
 * pour invalider précisément après une modification.
 */
export const qk = {
  publicShops: (params: object) => ["public", "shops", params] as const,
  /** La réponse est traduite : la langue fait partie de la clé. */
  publicShop: (slug: string, lang: string) => ["public", "shop", slug, { lang }] as const,
  platformInfo: () => ["public", "platform-info"] as const,
  shopMe: () => ["shop", "me"] as const,
  shopProducts: (params: object) => ["shop", "products", params] as const,
  shopOrders: (params: object) => ["shop", "orders", params] as const,
  shopDashboard: (month?: string) => ["shop", "dashboard", month ?? "current"] as const,
  notificationsCount: () => ["notifications", "unread-count"] as const,
  adminShops: (params: object) => ["admin", "shops", params] as const,
};
