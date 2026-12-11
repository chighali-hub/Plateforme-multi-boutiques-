/**
 * Routes de la fonctionnalité « shop-import » : Import Excel et ZIP (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "shop-import";

export const shopImportRoutes: RouteObject[] = [
  page("import", { ns, title: "titles.import" }),
  page("import/:jobId", { ns, title: "titles.importJob" }),
];
