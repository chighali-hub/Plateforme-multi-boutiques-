/** Types du panier et du devis, déduits du schéma OpenAPI (phase 7). */
import type { components } from "@/shared/api/schema";

export type CartQuote = components["schemas"]["CartQuote"];
export type CartQuoteLine = components["schemas"]["CartQuoteLine"];
export type CartBank = components["schemas"]["CartBank"];
export type CartItemRequest = components["schemas"]["CartItemRequest"];
