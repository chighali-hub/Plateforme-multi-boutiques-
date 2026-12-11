/**
 * Routes de la fonctionnalité « shop-orders » : Commandes de la boutique (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "shop-orders";

export const shopOrdersRoutes: RouteObject[] = [
  page("commandes", { ns, title: "titles.orders" }),
  page("commandes/:id", { ns, title: "titles.order" }),
];
