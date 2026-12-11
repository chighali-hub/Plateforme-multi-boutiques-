/**
 * Routes de la fonctionnalité « shop-dashboard » : Tableau de bord et recharge (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { indexPage, page } from "@/shared/routing";

const ns = "shop-dashboard";

export const shopDashboardRoutes: RouteObject[] = [
  indexPage({ ns, title: "titles.dashboard" }),
  page("recharge", { ns, title: "titles.recharge" }),
];
