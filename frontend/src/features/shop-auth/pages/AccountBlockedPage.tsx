import { useTranslation } from "react-i18next";

import { AccountBlockedIllustration } from "@/design-system/illustrations/AccountBlockedIllustration";

import { AccountLockPanel } from "../components/AccountLockPanel";
import { useAdminContact } from "../useAdminContact";

/** `/compte-bloque` (03 §3.3) : « Votre compte a été bloqué. Contactez l'administration », WhatsApp. */
export function AccountBlockedPage() {
  const { t } = useTranslation("shop-auth");
  const contact = useAdminContact("SHOP_BLOCKED");
  return (
    <AccountLockPanel
      title={t("accountBlocked.title")}
      description={t("accountBlocked.text")}
      contact={contact}
      illustration={<AccountBlockedIllustration />}
    />
  );
}
