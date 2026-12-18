/** Types de la page boutique et de la fiche produit, déduits du schéma OpenAPI (07 §3). */
import type { components } from "@/shared/api/schema";

export type PublicShopDetail = components["schemas"]["PublicShopDetail"];
export type PublicCategory = components["schemas"]["PublicCategory"];
export type PublicProduct = components["schemas"]["PublicProduct"];
export type PublicProductDetail = components["schemas"]["PublicProductDetail"];

/**
 * Contexte passé par la page boutique à sa route enfant (la fiche produit) : la fiche s'ouvre en
 * **fenêtre** quand on y arrive depuis la grille (navigation « PUSH »), en **page** à l'ouverture
 * directe ou au partage du lien.
 */
export interface ProductOutletContext {
  isModal: boolean;
}
