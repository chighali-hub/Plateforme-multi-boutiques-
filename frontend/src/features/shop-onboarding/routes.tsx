/**
 * Routes de la fonctionnalité « shop-onboarding » : Bienvenue, design, conditions (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "shop-onboarding";

export const shopOnboardingRoutes: RouteObject[] = [
  page("bienvenue", { ns, title: "titles.welcome" }),
  page("design", { ns, title: "titles.design" }),
  page("conditions", { ns, title: "titles.terms" }),
];
