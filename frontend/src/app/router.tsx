/**
 * Toutes les routes de 03 §1, assemblées à partir des `routes.tsx` des fonctionnalités
 * (05 §5 : une ligne par fonctionnalité). Trois arbres (04 §4) : public, boutique, admin.
 * Les coquilles des espaces boutique et admin sont chargées à la demande : un client du site
 * public ne télécharge pas le code des dashboards.
 */
import { createBrowserRouter, type RouteObject } from "react-router";

import { adminLoginRoutes, adminRoutes } from "@/features/admin/routes";
import { checkoutRoutes } from "@/features/checkout/routes";
import { notificationsRoutes } from "@/features/notifications/routes";
import { orderTrackingRoutes } from "@/features/order-tracking/routes";
import { publicShopRoutes } from "@/features/public-shop/routes";
import { publicShopsRoutes } from "@/features/public-shops/routes";
import { shopAuthRoutes, shopLockRoutes } from "@/features/shop-auth/routes";
import { shopCatalogRoutes } from "@/features/shop-catalog/routes";
import { shopDashboardRoutes } from "@/features/shop-dashboard/routes";
import { shopImportRoutes } from "@/features/shop-import/routes";
import { shopOnboardingRoutes } from "@/features/shop-onboarding/routes";
import { shopOrdersRoutes } from "@/features/shop-orders/routes";
import { shopSettingsRoutes } from "@/features/shop-settings/routes";
import { ADMIN_BASE_PATH, SHOP_BASE_PATH } from "@/shared/lib/paths";
import { page } from "@/shared/routing";

import { RedirectIfAuthenticated } from "./guards/RedirectIfAuthenticated";
import { RequireAdmin } from "./guards/RequireAdmin";
import { RequireShop } from "./guards/RequireShop";
import { RequireShopState } from "./guards/RequireShopState";
import { AuthLayout } from "./layouts/AuthLayout";
import { PublicLayout } from "./layouts/PublicLayout";
import { RootLayout } from "./RootLayout";
import { RootErrorBoundary } from "./errors/RootErrorBoundary";
import { RouteErrorBoundary } from "./errors/RouteErrorBoundary";

/** Page introuvable, déclarée dans chaque espace pour s'afficher dans sa coquille. */
const notFound = () =>
  page("*", {
    ns: "common",
    title: "pages.notFound",
    component: () => import("./errors/NotFoundPage").then((module) => module.NotFoundPage),
  });

/**
 * Présentation du design system (02, phase 2) : chaque composant dans toutes ses variantes.
 * Développement seulement : au build, la condition vaut `false` et la page n'est pas produite.
 */
const designRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        ...page("/_design", {
          ns: "design",
          title: "title",
          component: () =>
            import("@/design-system/showcase/DesignPage").then((module) => module.DesignPage),
        }),
        // Démonstration de l'ErrorBoundary (bouton « Provoquer une erreur ») : page minimale.
        ErrorBoundary: RootErrorBoundary,
      },
    ]
  : [];

export const appRoutes: RouteObject[] = [
  {
    Component: RootLayout,
    ErrorBoundary: RootErrorBoundary,
    HydrateFallback: () => null,
    children: [
      ...designRoutes,
      {
        Component: PublicLayout,
        children: [
          {
            ErrorBoundary: RouteErrorBoundary,
            children: [
              ...publicShopsRoutes,
              ...publicShopRoutes,
              ...checkoutRoutes,
              ...orderTrackingRoutes,
              ...shopLockRoutes,
              notFound(),
            ],
          },
        ],
      },
      {
        Component: RedirectIfAuthenticated,
        children: [
          {
            element: <AuthLayout space="shop" />,
            children: [{ ErrorBoundary: RouteErrorBoundary, children: shopAuthRoutes }],
          },
        ],
      },
      {
        path: SHOP_BASE_PATH,
        Component: RequireShop,
        children: [
          {
            lazy: async () => ({ Component: (await import("./layouts/ShopLayout")).ShopLayout }),
            children: [
              {
                Component: RequireShopState,
                ErrorBoundary: RouteErrorBoundary,
                children: [
                  ...shopOnboardingRoutes,
                  ...shopDashboardRoutes,
                  ...shopOrdersRoutes,
                  ...shopCatalogRoutes,
                  ...shopImportRoutes,
                  ...shopSettingsRoutes,
                  ...notificationsRoutes,
                  notFound(),
                ],
              },
            ],
          },
        ],
      },
      {
        path: ADMIN_BASE_PATH,
        children: [
          {
            Component: RedirectIfAuthenticated,
            children: [
              {
                element: <AuthLayout space="admin" />,
                children: [{ ErrorBoundary: RouteErrorBoundary, children: adminLoginRoutes }],
              },
            ],
          },
          {
            Component: RequireAdmin,
            children: [
              {
                lazy: async () => ({
                  Component: (await import("./layouts/AdminLayout")).AdminLayout,
                }),
                children: [
                  {
                    ErrorBoundary: RouteErrorBoundary,
                    children: [...adminRoutes, ...notificationsRoutes, notFound()],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(appRoutes);
}
