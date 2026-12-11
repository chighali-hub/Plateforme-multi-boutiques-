import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, ScrollRestoration, useNavigate } from "react-router";

import { SHOP_LOCK_PATHS, type SessionEvent, useSessionEvents } from "@/shared/auth";
import { usePageTitle } from "@/shared/routing";

/** Titre de l'onglet traduit (04 §4) : « Page · Plateforme multi-boutiques ». */
function useDocumentTitle() {
  const { t } = useTranslation();
  const page = usePageTitle();
  const app = t("app.name");
  const title = page ? t("app.documentTitle", { page, app }) : app;
  useEffect(() => {
    document.title = title;
  }, [title]);
}

/**
 * Boutique expirée ou bloquée, où que l'on soit (page de connexion comprise) : page dédiée.
 * Dans les espaces réservés, les gardes font la même redirection à partir de l'état de la
 * session ; les deux mènent au même chemin.
 */
function useShopLockRedirect() {
  const navigate = useNavigate();
  useSessionEvents((event: SessionEvent) => {
    if (event.type === "shop-locked") {
      void navigate(SHOP_LOCK_PATHS[event.lock.code], { replace: true });
    }
  });
}

/** Racine de toutes les routes. */
export function RootLayout() {
  useDocumentTitle();
  useShopLockRedirect();
  return (
    <>
      <ScrollRestoration />
      <Outlet />
    </>
  );
}
