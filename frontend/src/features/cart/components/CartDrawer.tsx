import { ImageOff, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { Button } from "@/design-system/components/Button";
import { Drawer } from "@/design-system/components/Drawer";
import { EmptyState } from "@/design-system/components/EmptyState";
import { ErrorState } from "@/design-system/components/ErrorState";
import { Price } from "@/design-system/components/Price";
import { Skeleton } from "@/design-system/components/Skeleton";
import { toast } from "@/design-system/components/toast";
import { EmptyCartIllustration } from "@/design-system/illustrations/EmptyCartIllustration";
import { useLanguage } from "@/shared/i18n";
import { formatNumber } from "@/shared/lib/format";

import { useCartQuote } from "../api";
import { cart, CART_MAX_QUANTITY, useCartLines } from "../store";
import type { CartQuoteLine } from "../types";

interface CartDrawerProps {
  slug: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Tiroir du panier d'une boutique (03 §2.5) : lignes recalculées par le serveur (miniature, nom,
 * prix unitaire, quantité modifiable, sous-total, retrait), total et acompte en pied, bouton or
 * « Effectuer le paiement ». Les produits devenus indisponibles sont retirés du panier et signalés.
 * Le devis n'est demandé que lorsque le tiroir est ouvert.
 */
export function CartDrawer({ slug, open, onOpenChange }: CartDrawerProps) {
  const { t } = useTranslation("cart");
  const language = useLanguage();
  const navigate = useNavigate();
  const lines = useCartLines(slug);
  const quoteQuery = useCartQuote(slug, lines, { enabled: open === true });
  const quote = quoteQuery.data;

  // Produits que le serveur a exclus (supprimés, dépubliés, indisponibles) : on les retire du
  // panier local et on le signale une seule fois. Le devis suivant repart d'un panier assaini.
  const unavailable = quote?.unavailable_product_ids;
  useEffect(() => {
    if (!unavailable || unavailable.length === 0) return;
    const present = cart.linesOf(slug).filter((line) => unavailable.includes(line.product_id));
    if (present.length === 0) return;
    cart.removeMany(
      slug,
      present.map((line) => line.product_id),
    );
    toast.warning(t("drawer.unavailableRemoved"));
  }, [slug, unavailable, t]);

  const checkout = () => {
    onOpenChange?.(false);
    void navigate(`/boutiques/${slug}/paiement`);
  };

  const hasItems = lines.length > 0;
  const purchasable = quote && quote.items.length > 0;

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={t("drawer.title")}
      footer={
        purchasable ? (
          <>
            <dl className="flex flex-col gap-1.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">{t("summary.total")}</dt>
                <dd>
                  <Price amount={quote.total_amount} className="font-semibold text-text" />
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex flex-col text-text-secondary">
                  {t("summary.deposit")}
                  <span className="text-xs text-muted">
                    {t("summary.depositHint", {
                      percent: formatNumber(quote.deposit_percent, language),
                    })}
                  </span>
                </dt>
                <dd>
                  <Price amount={quote.deposit_amount} className="text-lg font-bold text-text" />
                </dd>
              </div>
            </dl>
            <Button variant="secondary" size="lg" onClick={checkout}>
              {t("checkout")}
            </Button>
          </>
        ) : undefined
      }
    >
      {!hasItems ? (
        <EmptyState
          illustration={<EmptyCartIllustration />}
          title={t("empty.title")}
          description={t("empty.text")}
          action={
            <Button variant="outline" onClick={() => onOpenChange?.(false)}>
              {t("empty.action")}
            </Button>
          }
        />
      ) : quoteQuery.isPending ? (
        <CartSkeleton />
      ) : !quote ? (
        <ErrorState
          announce
          title={t("error.title")}
          description={t("error.text")}
          onRetry={() => void quoteQuery.refetch()}
        />
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {quote.items.map((line) => (
            <CartLineRow key={line.product_id} slug={slug} line={line} />
          ))}
        </ul>
      )}
    </Drawer>
  );
}

/** Une ligne du panier : miniature, nom, prix unitaire, sélecteur de quantité, sous-total, retrait. */
function CartLineRow({ slug, line }: { slug: string; line: CartQuoteLine }) {
  const { t } = useTranslation("cart");
  const atMax = line.quantity >= CART_MAX_QUANTITY;
  return (
    <li className="flex gap-3 py-4 first:pt-0">
      <span className="size-16 shrink-0 overflow-hidden rounded-md bg-surface-sunken">
        {line.thumbnail_url ? (
          <img
            src={line.thumbnail_url}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <span className="grid size-full place-items-center text-text-secondary">
            <ImageOff aria-hidden="true" className="size-5" />
          </span>
        )}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="line-clamp-2 text-sm font-medium text-text">{line.name}</p>
        <Price amount={line.unit_price} className="text-xs text-text-secondary" />

        <div className="mt-1 flex items-center justify-between gap-2">
          <div
            role="group"
            aria-label={t("drawer.quantity", { name: line.name })}
            className="flex items-center gap-1"
          >
            <Button
              variant="outline"
              size="sm"
              className="size-8 px-0"
              aria-label={t("drawer.decrease")}
              disabled={line.quantity <= 1}
              onClick={() => cart.setQuantity(slug, line.product_id, line.quantity - 1)}
            >
              <Minus aria-hidden="true" />
            </Button>
            <output
              aria-live="polite"
              className="min-w-6 text-center text-sm font-semibold tabular-nums"
            >
              {line.quantity}
            </output>
            <Button
              variant="outline"
              size="sm"
              className="size-8 px-0"
              aria-label={t("drawer.increase")}
              disabled={atMax}
              onClick={() => cart.setQuantity(slug, line.product_id, line.quantity + 1)}
            >
              <Plus aria-hidden="true" />
            </Button>
          </div>
          <Price amount={line.line_total} className="text-sm font-bold text-text" />
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="size-8 self-start text-muted"
        aria-label={t("drawer.remove", { name: line.name })}
        onClick={() => cart.remove(slug, line.product_id)}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </li>
  );
}

/** Squelette pendant le premier calcul du devis. */
function CartSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex gap-3">
          <Skeleton shape="block" className="size-16 rounded-md" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton shape="line" className="w-3/4" />
            <Skeleton shape="line" className="w-1/3" />
            <Skeleton shape="block" className="h-8 w-28 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}
