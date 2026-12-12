import { useTranslation } from "react-i18next";

import { AccountExpiredIllustration } from "@/design-system/illustrations/AccountExpiredIllustration";
import { type Language, useLanguage } from "@/shared/i18n";
import { formatDate } from "@/shared/lib/format";

import { AccountLockPanel } from "../components/AccountLockPanel";
import { displayPhone } from "../displayPhone";
import { useAdminContact } from "../useAdminContact";

/** Date des `details` en JJ/MM/AAAA ; `undefined` si elle est absente ou illisible. */
function expiryDate(value: string | undefined, language: Language): string | undefined {
  if (!value) return undefined;
  try {
    return formatDate(value, language, "date");
  } catch {
    return undefined;
  }
}

/**
 * `/compte-expire` (03 §3.3) : « Ce compte a expiré le JJ/MM/AAAA. Pour le recharger,
 * contactez le +222 XX XX XX XX », bouton WhatsApp. Sans date ni numéro, le texte s'adapte.
 */
export function AccountExpiredPage() {
  const { t } = useTranslation("shop-auth");
  const language = useLanguage();
  const contact = useAdminContact("SHOP_EXPIRED");
  const date = expiryDate(contact.expiredAt, language);
  const phone = contact.phone ? displayPhone(contact.phone) : undefined;

  let description: string | undefined;
  // Le texte dépend du numéro : rien tant qu'il se charge, pour ne pas changer sous les yeux.
  if (contact.isPending) description = undefined;
  else if (date && phone) description = t("accountExpired.textDatePhone", { date, phone });
  else if (date) description = t("accountExpired.textDate", { date });
  else if (phone) description = t("accountExpired.textPhone", { phone });
  else description = t("accountExpired.text");

  return (
    <AccountLockPanel
      title={t("accountExpired.title")}
      description={description}
      contact={contact}
      illustration={<AccountExpiredIllustration />}
    />
  );
}
