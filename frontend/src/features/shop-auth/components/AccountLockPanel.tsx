import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { buttonVariants } from "@/design-system/components/buttonVariants";
import { LoadingState } from "@/design-system/components/LoadingState";
import { Skeleton } from "@/design-system/components/Skeleton";
import { StatePanel } from "@/design-system/components/StatePanel";
import { WhatsAppButton } from "@/design-system/components/WhatsAppButton";
import { SHOP_LOGIN_PATH } from "@/shared/lib/paths";

import type { AdminContact } from "../useAdminContact";

export interface AccountLockPanelProps {
  title: string;
  /** Absent pendant le chargement quand il dépend des contacts (numéro). */
  description?: string;
  contact: AdminContact;
  /** Illustration de 10 §3.2 (`account-expired`, `account-blocked`), en partie 2. */
  illustration?: ReactNode;
}

/**
 * Page d'un compte expiré ou bloqué (03 §3.3) : titre, texte, gros bouton WhatsApp, e-mail de
 * l'administration s'il est connu. L'e-mail est un texte et non un lien `mailto:` : seuls les
 * liens `https:`, `tel:` et WhatsApp sont construits à partir des données (08 §3).
 */
export function AccountLockPanel({
  title,
  description,
  contact,
  illustration,
}: AccountLockPanelProps) {
  const { t } = useTranslation("shop-auth");
  return (
    <StatePanel
      headingLevel={1}
      illustration={illustration}
      title={title}
      description={description}
    >
      {contact.isPending ? (
        <LoadingState className="flex flex-col items-center gap-3">
          <Skeleton className="w-64" />
          <Skeleton shape="block" className="h-13 w-60" />
        </LoadingState>
      ) : (
        <>
          {contact.whatsappUrl ? (
            <WhatsAppButton href={contact.whatsappUrl} size="lg">
              {t("contact.whatsapp")}
            </WhatsAppButton>
          ) : null}
          {contact.email ? (
            <dl className="basis-full text-sm">
              <dt className="text-text-secondary">{t("contact.email")}</dt>
              <dd dir="ltr" className="font-medium break-all text-text">
                {contact.email}
              </dd>
            </dl>
          ) : null}
        </>
      )}
      <Link to={SHOP_LOGIN_PATH} className={buttonVariants({ variant: "ghost" })}>
        {t("contact.login")}
      </Link>
    </StatePanel>
  );
}
