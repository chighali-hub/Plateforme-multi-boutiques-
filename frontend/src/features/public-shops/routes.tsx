/**
 * Routes de la fonctionnalité « public-shops » : Accueil et recherche (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { indexPage, page } from "@/shared/routing";

const ns = "public-shops";

export const publicShopsRoutes: RouteObject[] = [
  indexPage({
    ns,
    title: "titles.home",
    component: () => import("./pages/HomePage").then((module) => module.HomePage),
  }),
  page("recherche", {
    ns,
    title: "titles.search",
    component: () => import("./pages/SearchResultsPage").then((module) => module.SearchResultsPage),
  }),
];
