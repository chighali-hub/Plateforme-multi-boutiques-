import { useTranslation } from "react-i18next";
import { Link, Outlet } from "react-router";

import { LanguageSwitch } from "@/design-system/components/LanguageSwitch";
import { SpaceRoot } from "@/design-system/components/SpaceRoot";
import { ThemeToggle } from "@/design-system/components/ThemeToggle";
import { Toasts } from "@/design-system/components/Toasts";
import { OrderBell } from "@/features/order-tracking";

import { OnlineGate } from "./OnlineGate";
import { MAIN_CONTENT_ID, SkipLink } from "./SkipLink";

/** Coquille du site public (03 §2, en-tête commun). */
export function PublicLayout() {
  const { t } = useTranslation();
  return (
    <SpaceRoot space="public" className="flex min-h-dvh flex-col bg-bg text-text">
      <SkipLink />
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to="/" className="me-auto text-lg font-bold text-primary">
            {t("app.name")}
          </Link>
          <nav aria-label={t("nav.main")} className="flex flex-wrap items-center gap-2">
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
          <OrderBell />
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </header>
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 p-4">
        <OnlineGate>
          <Outlet />
        </OnlineGate>
      </main>
      <Toasts />
    </SpaceRoot>
  );
}
