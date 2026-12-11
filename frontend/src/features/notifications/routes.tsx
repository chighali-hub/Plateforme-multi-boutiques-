/**
 * Routes de la fonctionnalité « notifications » : Notifications (boutique et administrateur) (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "notifications";

export const notificationsRoutes: RouteObject[] = [
  page("notifications", { ns, title: "titles.notifications" }),
];
