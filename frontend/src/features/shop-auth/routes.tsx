/**
 * Routes de la fonctionnalité « shop-auth » : Inscription, code, connexion, mot de passe oublié, compte expiré ou bloqué (03-pages-et-parcours.md §1).
 * Chemins relatifs à l'espace qui les accueille (src/app/routes.tsx).
 */
import type { RouteObject } from "react-router";

import { page } from "@/shared/routing";

const ns = "shop-auth";

export const shopAuthRoutes: RouteObject[] = [
  page("creer-ma-boutique", {
    ns,
    title: "titles.register",
    component: () => import("./pages/RegisterPage").then((module) => module.RegisterPage),
  }),
  page("creer-ma-boutique/verification", {
    ns,
    title: "titles.verifyEmail",
    component: () => import("./pages/VerifyEmailPage").then((module) => module.VerifyEmailPage),
  }),
  page("connexion", {
    ns,
    title: "titles.login",
    component: () => import("./pages/LoginPage").then((module) => module.LoginPage),
  }),
  page("mot-de-passe-oublie", {
    ns,
    title: "titles.forgotPassword",
    component: () =>
      import("./pages/ForgotPasswordPage").then((module) => module.ForgotPasswordPage),
  }),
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
