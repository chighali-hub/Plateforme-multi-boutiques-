/** Types du suivi des commandes, déduits du schéma OpenAPI (phase 7). */
import type { components } from "@/shared/api/schema";

export type TrackedOrder = components["schemas"]["TrackedOrder"];
export type TrackedShop = components["schemas"]["TrackedShop"];
export type OrderStatus = components["schemas"]["OrderStatusEnum"];
