/**
 * Routes de la fonctionnalité « order-tracking » : Suivi des commandes du client (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "order-tracking";

export const orderTrackingRoutes: RouteObject[] = [
  page("mes-commandes", {
    ns,
    title: "titles.tracking",
    component: () => import("./pages/MyOrdersPage").then((module) => module.MyOrdersPage),
  }),
];
