/**
 * Routes de la fonctionnalité « shop-settings » : Profil, banques et paramètres (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "shop-settings";

export const shopSettingsRoutes: RouteObject[] = [
  page("profil", { ns, title: "titles.profile" }),
  page("parametres", { ns, title: "titles.settings" }),
];
