/**
 * Routes de la fonctionnalité « public-shop » : Page boutique et fiche produit (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "public-shop";

export const publicShopRoutes: RouteObject[] = [
  page("boutiques/:slug", { ns, title: "titles.shop" }),
  page("boutiques/:slug/produits/:id", { ns, title: "titles.product" }),
];
