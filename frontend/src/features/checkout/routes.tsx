/**
 * Routes de la fonctionnalité « checkout » : Paiement par capture et confirmation (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "checkout";

export const checkoutRoutes: RouteObject[] = [
  page("boutiques/:slug/paiement", {
    ns,
    title: "titles.payment",
    component: () => import("./pages/CheckoutPage").then((module) => module.CheckoutPage),
  }),
  page("commande/:reference", {
    ns,
    title: "titles.confirmation",
    component: () =>
      import("./pages/OrderConfirmationPage").then((module) => module.OrderConfirmationPage),
  }),
];
