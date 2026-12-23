import { Copy, Phone } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router";

import { Button } from "@/design-system/components/Button";
import { buttonVariants } from "@/design-system/components/buttonVariants";
import { Price } from "@/design-system/components/Price";
import { SuccessState } from "@/design-system/components/SuccessState";
import { WhatsAppButton } from "@/design-system/components/WhatsAppButton";
import { toast } from "@/design-system/components/toast";
import { SuccessOrderIllustration } from "@/design-system/illustrations/SuccessOrderIllustration";
import { cart } from "@/features/cart";
import { tracking } from "@/features/order-tracking";
import { formatPhone, normalizePhone, telHref } from "@/shared/lib/phone";

import type { OrderConfirmationState } from "../types";

/**
 * Confirmation de commande `/commande/:reference` (03 §2.7). Arrivée depuis le paiement, elle reçoit
 * la commande dans l'état de navigation : elle vide alors le panier de la boutique et mémorise la
 * commande pour le suivi, puis affiche le succès, la référence (copiable), les montants et les
 * contacts. Ouverte directement (lien partagé), elle affiche la référence de l'URL et renvoie vers
 * le suivi des commandes.
 */
export function OrderConfirmationPage() {
  const { t } = useTranslation("checkout");
  const { t: tCommon } = useTranslation();
  const { reference = "" } = useParams();
  const location = useLocation();
  const state = location.state as OrderConfirmationState | null;
  const order = state?.order;

  // Effets de la confirmation : vider le panier de la boutique et suivre la commande. Une seule
  // fois (les deux actions sont idempotentes, mais on évite tout double appel).
  const applied = useRef(false);
  useEffect(() => {
    if (applied.current || !state) return;
    applied.current = true;
    cart.clear(state.slug);
    tracking.track(state.order.reference, state.phone);
  }, [state]);

  const copyReference = () => {
    void navigator.clipboard?.writeText(reference);
    toast.success(t("confirmation.copied"));
  };

  const shopPhone = order ? normalizePhone(order.shop.phone) : null;
  const continueTo = state ? `/boutiques/${state.slug}` : "/";

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <SuccessState
        announce
        headingLevel={1}
        illustration={<SuccessOrderIllustration />}
        title={t("confirmation.title")}
        description={order ? t("confirmation.text") : t("confirmation.directText")}
        actions={
          <>
            <Link to={continueTo} className={buttonVariants()}>
              {t("confirmation.continue")}
            </Link>
            <Link to="/mes-commandes" className={buttonVariants({ variant: "outline" })}>
              {t("confirmation.track")}
            </Link>
          </>
        }
      />

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted">{t("confirmation.reference")}</p>
            <p className="text-lg font-bold break-all text-text tabular-nums">{reference}</p>
          </div>
          <Button
            variant="outline"
            size="icon"
            className="shrink-0"
            aria-label={t("confirmation.copyReference")}
            onClick={copyReference}
          >
            <Copy aria-hidden="true" />
          </Button>
        </div>

        {order && (
          <>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-4 text-sm">
              <div className="flex flex-col">
                <dt className="text-text-secondary">{t("confirmation.paid")}</dt>
                <dd>
                  <Price amount={order.amount_paid} className="font-semibold text-text" />
                </dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-text-secondary">{t("confirmation.remaining")}</dt>
                <dd>
                  <Price amount={order.remaining_amount} className="font-semibold text-text" />
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <p className="text-sm font-semibold text-text">{t("confirmation.contactTitle")}</p>
              <p className="text-sm text-text-secondary">{order.shop.name}</p>
              <div className="flex flex-wrap gap-2">
                {shopPhone && (
                  <a
                    href={telHref(shopPhone)}
                    aria-label={tCommon("contact.call", { phone: formatPhone(shopPhone) })}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <Phone aria-hidden="true" />
                    {t("confirmation.call")}
                  </a>
                )}
                <WhatsAppButton href={order.shop.whatsapp_url} variant="outline" size="sm" />
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
