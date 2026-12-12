import { useTranslation } from "react-i18next";

import { AlertDialog } from "@/design-system/components/AlertDialog";
import { Button } from "@/design-system/components/Button";
import { logout } from "@/shared/auth";

/**
 * Déconnexion avec confirmation (03 §4.3) : `AlertDialog` neutre (09 §19 E), « Annuler » reçoit le
 * focus initial ; Échap annule et rend le focus au bouton.
 */
export function LogoutButton() {
  const { t } = useTranslation();
  return (
    <AlertDialog
      tone="neutral"
      title={t("session.logoutConfirmTitle")}
      description={t("session.logoutConfirmText")}
      confirmLabel={t("session.logout")}
      cancelLabel={t("session.cancel")}
      onConfirm={logout}
      trigger={
        <Button variant="ghost" size="sm">
          {t("session.logout")}
        </Button>
      }
    />
  );
}
