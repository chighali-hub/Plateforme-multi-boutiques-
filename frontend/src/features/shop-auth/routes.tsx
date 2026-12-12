/**
 * Routes de la fonctionnalité « shop-auth » : Inscription, code, connexion, mot de passe oublié, compte expiré ou bloqué (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "shop-auth";

export const shopAuthRoutes: RouteObject[] = [
  page("creer-ma-boutique", { ns, title: "titles.register" }),
  page("creer-ma-boutique/verification", { ns, title: "titles.verifyEmail" }),
  page("connexion", { ns, title: "titles.login" }),
  page("mot-de-passe-oublie", { ns, title: "titles.forgotPassword" }),
];

export const shopLockRoutes: RouteObject[] = [
  page("compte-expire", {
    ns,
    title: "titles.accountExpired",
    component: () =>
      import("./pages/AccountExpiredPage").then((module) => module.AccountExpiredPage),
  }),
  page("compte-bloque", {
    ns,
    title: "titles.accountBlocked",
    component: () =>
      import("./pages/AccountBlockedPage").then((module) => module.AccountBlockedPage),
  }),
];
