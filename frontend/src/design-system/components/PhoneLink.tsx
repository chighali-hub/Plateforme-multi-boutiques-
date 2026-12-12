import { Phone } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";
import { formatPhone, normalizePhone, telHref } from "@/shared/lib/phone";

export interface PhoneLinkProps {
  /** Numéro mauritanien, saisi ou normalisé (`36123456`, `+222 36 12 34 56`). */
  phone: string;
  /** Icône de téléphone avant le numéro (par défaut). */
  icon?: boolean;
  className?: string;
}

/**
 * Numéro de téléphone cliquable (09 §9.1) : `tel:+222…`, affiché par paires (« 36 12 34 56 »),
 * de gauche à droite même en arabe. Nom accessible « Appeler le 36 12 34 56 ». Un numéro
 * invalide est affiché tel quel, sans lien.
 */
export function PhoneLink({ phone, icon = true, className }: PhoneLinkProps) {
  const { t } = useTranslation();
  const normalized = normalizePhone(phone);
  if (!normalized) {
    return (
      <span dir="ltr" className={cn("tabular-nums", className)}>
        {phone}
      </span>
    );
  }
  const shown = formatPhone(normalized);
  return (
    <a
      href={telHref(normalized)}
      aria-label={t("contact.call", { phone: shown })}
      className={cn(
        "inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline",
        "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      {icon && <Phone aria-hidden="true" className="size-4 shrink-0" />}
      <span dir="ltr" className="whitespace-nowrap tabular-nums">
        {shown}
      </span>
    </a>
  );
}
