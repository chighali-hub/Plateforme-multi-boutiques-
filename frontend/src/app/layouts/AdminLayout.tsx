import { useTranslation } from "react-i18next";

import { adminPath } from "@/shared/lib/paths";

import { DashboardShell } from "./DashboardShell";

/** Coquille de l'espace administrateur (thème Registre, `data-space="admin"`). */
export function AdminLayout() {
  const { t } = useTranslation();
  const items = [
    { to: adminPath(), label: t("nav.admin.dashboard"), end: true },
    { to: adminPath("boutiques"), label: t("nav.admin.shops") },
    { to: adminPath("recharges"), label: t("nav.admin.recharges") },
    { to: adminPath("audit"), label: t("nav.admin.audit") },
    { to: adminPath("parametres"), label: t("nav.admin.settings") },
    { to: adminPath("notifications"), label: t("nav.notifications") },
  ];
  return (
    <DashboardShell space="admin" title={t("space.admin")} navLabel={t("nav.main")} items={items} />
  );
}
