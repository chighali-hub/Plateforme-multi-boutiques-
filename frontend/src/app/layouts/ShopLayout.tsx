import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useSession } from "@/shared/auth";
import { shopPath } from "@/shared/lib/paths";

import { DashboardShell } from "./DashboardShell";

/** Coquille de l'espace boutique (03 §4.3). */
export function ShopLayout() {
  const { t } = useTranslation();
  const { user } = useSession();
  const slug = user?.shop?.slug;
  const items = [
    { to: shopPath(), label: t("nav.shop.dashboard"), end: true },
    { to: shopPath("commandes"), label: t("nav.shop.orders") },
    { to: shopPath("produits"), label: t("nav.shop.products") },
    { to: shopPath("categories"), label: t("nav.shop.categories") },
    { to: shopPath("import"), label: t("nav.shop.import") },
    { to: shopPath("recharge"), label: t("nav.shop.recharge") },
    { to: shopPath("profil"), label: t("nav.shop.profile") },
    { to: shopPath("parametres"), label: t("nav.shop.settings") },
    { to: shopPath("notifications"), label: t("nav.notifications") },
  ];
  return (
    <DashboardShell
      space="shop"
      title={t("space.shop")}
      navLabel={t("nav.main")}
      items={items}
      actions={
        slug ? (
          <Link
            to={`/boutiques/${encodeURIComponent(slug)}`}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary-soft"
          >
            {t("nav.viewMyShop")}
          </Link>
        ) : null
      }
    />
  );
}
