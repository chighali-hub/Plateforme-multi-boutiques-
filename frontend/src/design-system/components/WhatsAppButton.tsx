import { MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { normalizePhone } from "@/shared/lib/phone";
import { safeUrl } from "@/shared/lib/safeUrl";
import { buildWhatsAppUrl, WHATSAPP_BASE_URL } from "@/shared/lib/whatsapp";

import { type ButtonVariantProps, buttonVariants } from "./buttonVariants";

export type WhatsAppButtonProps = ButtonVariantProps & {
  /** Texte du bouton ; « WhatsApp » par défaut. */
  children?: ReactNode;
  className?: string;
} & (
    | {
        /** Lien déjà construit par l'API (`whatsapp_url`), à préférer (08 §5). */
        href: string;
        phone?: never;
        text?: never;
      }
    | {
        href?: never;
        /** Numéro mauritanien, saisi ou normalisé (`36 12 34 56`, `+222…`). */
        phone: string;
        /** Message pré-rempli, encodé comme le backend. */
        text?: string;
      }
  );

/** Lien WhatsApp vérifié : `https://wa.me/…` seulement (08 §3), sinon `null`. */
function whatsappHref(props: WhatsAppButtonProps): string | null {
  if (props.href !== undefined) {
    const url = safeUrl(props.href);
    return url?.startsWith(WHATSAPP_BASE_URL) ? url : null;
  }
  const phone = normalizePhone(props.phone);
  return phone ? buildWhatsAppUrl(phone, props.text) : null;
}

/**
 * Bouton qui ouvre une conversation WhatsApp (09 §9.1, 08 §5) : lien externe dans un nouvel
 * onglet, `rel="noopener noreferrer"`, annoncé « s'ouvre dans un nouvel onglet ». Le lien vient
 * de l'API (`whatsapp_url`) ou est construit comme `build_whatsapp_url` du backend. Un lien
 * absent (`""`, l'administrateur n'a pas renseigné son numéro), invalide ou qui ne mène pas à
 * `wa.me` n'affiche rien : l'appelant montre alors son texte de repli.
 */
export function WhatsAppButton(props: WhatsAppButtonProps) {
  const { t } = useTranslation();
  const href = whatsappHref(props);
  if (!href) return null;
  const { variant = "primary", size, className, children } = props;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({ variant, size, className })}
    >
      <MessageCircle aria-hidden="true" />
      {children ?? t("contact.whatsapp")} <span className="sr-only">{t("contact.newTab")}</span>
    </a>
  );
}
