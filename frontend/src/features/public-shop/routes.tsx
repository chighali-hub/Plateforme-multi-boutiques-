/**
 * Routes de la fonctionnalité « public-shop » : page boutique et fiche produit
 * (03-pages-et-parcours.md §1). La fiche produit est une route **enfant** de la boutique : elle
 * s'affiche en fenêtre par-dessus la boutique (clic dans la grille) ou en page pleine (ouverture
 * directe). Chemins relatifs à l'espace qui les accueille (src/app/router.tsx).
 */
import type { RouteObject } from "react-router";

import { i18n } from "@/shared/i18n";
import { page } from "@/shared/routing";

const ns = "public-shop";

export const publicShopRoutes: RouteObject[] = [
  {
    path: "boutiques/:slug",
    handle: { ns, title: "titles.shop" },
    lazy: async () => {
      // La boutique et la fiche produit utilisent aussi les textes du panier (bouton, tiroir,
      // ajout) : on charge l'espace « cart » avec la page, pour la boutique comme pour sa fiche
      // enfant (la route parente est toujours montée).
      const [{ ShopPage }] = await Promise.all([
        import("./pages/ShopPage"),
        i18n.loadNamespaces([ns, "cart"]),
      ]);
      return { Component: ShopPage };
    },
    children: [
      page("produits/:id", {
        ns,
        title: "titles.product",
        component: () => import("./pages/ProductPage").then((module) => module.ProductPage),
      }),
    ],
  },
];
