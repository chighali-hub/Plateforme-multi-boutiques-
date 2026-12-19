import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";

import { buttonVariants, DIRECTIONAL_ICON } from "@/design-system/components/buttonVariants";
import { EmptyState } from "@/design-system/components/EmptyState";
import { ErrorState } from "@/design-system/components/ErrorState";
import { LoadingState } from "@/design-system/components/LoadingState";
import { Skeleton } from "@/design-system/components/Skeleton";
import { EmptyCartIllustration } from "@/design-system/illustrations/EmptyCartIllustration";
import { useCartLines, useCartQuote } from "@/features/cart";

import { OrderSummary } from "../components/OrderSummary";
import { PaymentForm } from "../components/PaymentForm";

/**
 * Page de paiement `/boutiques/:slug/paiement` (03 §2.6). Deux colonnes sur grand écran : à gauche,
 * « Payer » (acompte, comptes bancaires, formulaire) ; à droite, « Votre commande » (récapitulatif
 * du devis). Un panier vide renvoie à la boutique ; le devis est recalculé par le serveur.
 */
export function CheckoutPage() {
  const { t } = useTranslation("checkout");
  const { slug = "" } = useParams();
  const lines = useCartLines(slug);
  const quoteQuery = useCartQuote(slug, lines, { enabled: lines.length > 0 });
  const quote = quoteQuery.data;

  const backToShop = (
    <Link to={`/boutiques/${slug}`} className={buttonVariants()}>
      {t("empty.action")}
    </Link>
  );

  if (lines.length === 0) {
    return (
      <EmptyState
        headingLevel={1}
        illustration={<EmptyCartIllustration />}
        title={t("empty.title")}
        description={t("empty.text")}
        action={backToShop}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          to={`/boutiques/${slug}`}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft aria-hidden="true" className={`size-4 ${DIRECTIONAL_ICON}`} />
          {t("back")}
        </Link>
        <h1 className="text-2xl font-bold text-text">{t("heading")}</h1>
      </div>

      {quoteQuery.isPending ? (
        <LoadingState label={t("loading")}>
          <CheckoutSkeleton />
        </LoadingState>
      ) : !quote ? (
        <ErrorState
          announce
          title={t("error.title")}
          description={t("error.text")}
          onRetry={() => void quoteQuery.refetch()}
        />
      ) : quote.items.length === 0 ? (
        <EmptyState
          illustration={<EmptyCartIllustration />}
          title={t("empty.title")}
          description={t("empty.text")}
          action={backToShop}
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <PaymentForm slug={slug} quote={quote} refetchQuote={() => void quoteQuery.refetch()} />
          <OrderSummary quote={quote} />
        </div>
      )}
    </div>
  );
}

/** Squelette pendant le calcul du devis de paiement. */
function CheckoutSkeleton() {
  return (
    <div
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]"
      aria-hidden="true"
    >
      <div className="flex flex-col gap-4">
        <Skeleton shape="block" className="h-28 w-full rounded-2xl" />
        <Skeleton shape="block" className="h-40 w-full rounded-2xl" />
      </div>
      <Skeleton shape="block" className="h-64 w-full rounded-2xl" />
    </div>
  );
}
