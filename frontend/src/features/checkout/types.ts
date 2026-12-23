/** Types du paiement et de la confirmation, déduits du schéma OpenAPI (phase 7). */
import type { components } from "@/shared/api/schema";

export type OrderCreated = components["schemas"]["OrderCreated"];

/**
 * État transmis par la page de paiement à la page de confirmation (`navigate(..., { state })`) :
 * la commande créée, le `slug` de la boutique (pour vider son panier et revenir à elle) et le
 * téléphone (pour mémoriser la commande dans le suivi). Absent si la confirmation est ouverte
 * directement (lien partagé, rechargement).
 */
export interface OrderConfirmationState {
  order: OrderCreated;
  slug: string;
  phone: string;
}
