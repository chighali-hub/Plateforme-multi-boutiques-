import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Link, Outlet } from "react-router";

import { LanguageSwitch } from "@/design-system/components/LanguageSwitch";
import { SpaceRoot } from "@/design-system/components/SpaceRoot";
import { ThemeToggle } from "@/design-system/components/ThemeToggle";
import { Toasts } from "@/design-system/components/Toasts";
import { OrderBell, OrderTrackingWatcher } from "@/features/order-tracking";

import { HeaderCart } from "./HeaderCart";
import { OnlineGate } from "./OnlineGate";
import { MAIN_CONTENT_ID, SkipLink } from "./SkipLink";

// Menu du téléphone (tiroir) chargé à la demande : hors du paquet initial (04 §7).
const PublicMobileMenu = lazy(() => import("./PublicMobileMenu"));

/**
 * Coquille du site public (03 §2, en-tête commun). L'en-tête reste fixé en haut pendant le
 * défilement, avec la cloche de suivi et le panier de la boutique en cours. Sur téléphone, il tient
 * sur une ligne : les liens, la langue et le thème passent dans un menu (tiroir).
 */
export function PublicLayout() {
  const { t } = useTranslation();
  return (
    <SpaceRoot space="public" className="flex min-h-dvh flex-col bg-bg text-text">
      <SkipLink />
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 sm:gap-3 sm:py-3">
          <Link
            to="/"
            className="me-auto min-w-0 truncate text-base font-bold text-primary sm:text-lg"
          >
            {t("app.name")}
          </Link>
          <nav aria-label={t("nav.main")} className="hidden items-center gap-2 sm:flex">
            <Link
              to="/creer-ma-boutique"
              className="rounded-md bg-secondary px-3 py-1.5 text-sm font-semibold text-secondary-fg hover:bg-secondary-hover"
            >
              {t("nav.createShop")}
            </Link>
            <Link
              to="/connexion"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary-soft"
            >
              {t("nav.login")}
            </Link>
          </nav>
          <div className="hidden items-center gap-3 sm:flex">
            <LanguageSwitch />
            <ThemeToggle />
          </div>
          <div className="flex items-center gap-1">
            <OrderBell />
            <HeaderCart />
            <Suspense fallback={<span aria-hidden="true" className="size-10 sm:hidden" />}>
              <PublicMobileMenu />
            </Suspense>
          </div>
        </div>
      </header>
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 p-4">
        <OnlineGate>
          <Outlet />
        </OnlineGate>
      </main>
      <OrderTrackingWatcher />
      <Toasts />
    </SpaceRoot>
  );
}
