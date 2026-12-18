import { MapPin, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";

import { buttonVariants } from "@/design-system/components/buttonVariants";
import { WhatsAppButton } from "@/design-system/components/WhatsAppButton";
import { cn } from "@/shared/lib/cn";
import { formatPhone, normalizePhone, telHref } from "@/shared/lib/phone";

import type { PublicShopDetail } from "../types";

/**
 * En-tête d'une boutique (03 §2.3) : bannière aux couleurs de la boutique (dégradé du primaire,
 * texte calculé pour rester lisible), logo dans un carré clair, nom (titre de la page), description
 * et adresse, boutons **Appeler** (`tel:`, couleur d'accent) et **WhatsApp** (lien vérifié de
 * l'API). Repli sur les rôles du système de design quand la couleur de la boutique n'est pas valide.
 */
export function ShopHeader({ shop, custom }: { shop: PublicShopDetail; custom: boolean }) {
  const { t } = useTranslation("public-shop");
  const { t: tCommon } = useTranslation();
  const phone = normalizePhone(shop.phone);

  const callClass = custom
    ? "bg-(--shop-accent) text-(--shop-accent-ink) not-disabled:hover:bg-(--shop-accent) not-disabled:hover:opacity-90"
    : "bg-surface text-text not-disabled:hover:bg-surface-sunken";
  const whatsappClass = custom
    ? "bg-(--shop-panel) text-(--shop-panel-ink) not-disabled:hover:bg-(--shop-panel) not-disabled:hover:opacity-90"
    : "bg-surface text-text not-disabled:hover:bg-surface-sunken";

  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl p-6 shadow-sm sm:p-8",
        custom
          ? "bg-linear-to-br from-(--shop-from) to-(--shop-to) text-(--shop-ink)"
          : "bg-primary text-primary-fg",
      )}
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <span
          className={cn(
            "grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl text-3xl font-bold sm:size-24",
            custom ? "bg-(--shop-panel) text-(--shop-panel-ink)" : "bg-surface text-text",
          )}
        >
          {shop.logo_url ? (
            <img
              src={shop.logo_url}
              alt=""
              decoding="async"
              className="size-full object-contain p-2"
            />
          ) : (
            <span aria-hidden="true">{shop.name.trim().charAt(0).toUpperCase()}</span>
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="text-2xl font-bold break-words sm:text-3xl">{shop.name}</h1>
          {shop.description && (
            <p className="max-w-2xl text-sm/relaxed opacity-90 sm:text-base/relaxed">
              {shop.description}
            </p>
          )}
          {shop.address && (
            <p className="flex items-center gap-1.5 text-sm opacity-90">
              <MapPin aria-hidden="true" className="size-4 shrink-0" />
              <span className="min-w-0">{shop.address}</span>
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:items-stretch">
          {phone && (
            <a
              href={telHref(phone)}
              aria-label={tCommon("contact.call", { phone: formatPhone(phone) })}
              className={buttonVariants({ className: callClass })}
            >
              <Phone aria-hidden="true" />
              {t("header.call")}
            </a>
          )}
          <WhatsAppButton href={shop.whatsapp_url} className={whatsappClass} />
        </div>
      </div>
    </section>
  );
}
