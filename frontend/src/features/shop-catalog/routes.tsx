/**
 * Routes de la fonctionnalité « shop-catalog » : Produits et catégories (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "shop-catalog";

export const shopCatalogRoutes: RouteObject[] = [
  page("produits", { ns, title: "titles.products" }),
  page("produits/nouveau", { ns, title: "titles.newProduct" }),
  page("produits/:id", { ns, title: "titles.editProduct" }),
  page("categories", { ns, title: "titles.categories" }),
];
