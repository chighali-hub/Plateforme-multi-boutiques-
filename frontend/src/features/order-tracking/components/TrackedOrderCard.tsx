import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { buttonVariants } from "@/design-system/components/buttonVariants";
import { Button } from "@/design-system/components/Button";
import { CARD_SURFACE } from "@/design-system/components/Card";
import { Price } from "@/design-system/components/Price";
import { StatusBadge } from "@/design-system/components/StatusBadge";
import { WhatsAppButton } from "@/design-system/components/WhatsAppButton";
import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format";

import { tracking, type TrackedRef } from "../store";
import type { TrackedOrder } from "../types";

/**
 * Carte d'une commande suivie (03 §2.8) : référence, statut (pastille colorée qui pulse à chaque
 * changement), total et montant payé, dates, motif du refus le cas échéant, lien vers la boutique
 * et WhatsApp, et un bouton « Ne plus suivre ». Une référence que le serveur ne renvoie pas
 * (inconnue ou téléphone différent) affiche « introuvable » avec la même possibilité de l'oublier.
 */
export function TrackedOrderCard({
  refItem,
  order,
}: {
  refItem: TrackedRef;
  order?: TrackedOrder;
}) {
  const { t } = useTranslation("order-tracking");
  const language = useLanguage();

  return (
    <li className={cn(CARD_SURFACE, "flex flex-col gap-4 p-4 sm:p-5")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted">{t("card.reference")}</p>
          <p className="font-semibold break-all text-text tabular-nums">{refItem.reference}</p>
        </div>
        {order && <StatusBadge kind="order" status={order.status} />}
      </div>

      {order ? (
        <>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div className="flex flex-col">
              <dt className="text-text-secondary">{t("card.total")}</dt>
              <dd>
                <Price amount={order.total_amount} className="font-semibold text-text" />
              </dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-text-secondary">{t("card.paid")}</dt>
              <dd>
                <Price amount={order.amount_paid} className="font-semibold text-text" />
              </dd>
            </div>
          </dl>

          <p className="flex flex-col gap-0.5 text-xs text-muted">
            <span>
              {t("card.placedOn", { date: formatDate(order.created_at, language, "dateTime") })}
            </span>
            <span>
              {t("card.updatedOn", { date: formatDate(order.updated_at, language, "dateTime") })}
            </span>
          </p>

          {order.status === "REJECTED" && order.rejection_reason && (
            <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
              <span className="font-semibold">{t("card.rejectionReason")} : </span>
              {order.rejection_reason}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/boutiques/${order.shop.slug}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {t("card.viewShop")}
            </Link>
            <WhatsAppButton href={order.shop.whatsapp_url} variant="outline" size="sm" />
            <Button
              variant="ghost"
              size="sm"
              className="ms-auto text-muted"
              onClick={() => tracking.untrack(refItem.reference)}
            >
              {t("card.untrack")}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-text-secondary">{t("card.notFound")}</p>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted"
            onClick={() => tracking.untrack(refItem.reference)}
          >
            {t("card.untrack")}
          </Button>
        </div>
      )}
    </li>
  );
}
