/**
 * Routes de la fonctionnalité « admin » : Espace administrateur (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { indexPage, page } from "@/shared/routing";

const ns = "admin";

export const adminLoginRoutes: RouteObject[] = [page("connexion", { ns, title: "titles.login" })];

export const adminRoutes: RouteObject[] = [
  indexPage({ ns, title: "titles.dashboard" }),
  page("boutiques", { ns, title: "titles.shops" }),
  page("boutiques/:id", { ns, title: "titles.shop" }),
  page("recharges", { ns, title: "titles.recharges" }),
  page("audit", { ns, title: "titles.audit" }),
  page("parametres", { ns, title: "titles.settings" }),
];
