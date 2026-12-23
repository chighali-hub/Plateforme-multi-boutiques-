import { ImageOff } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import { CARD_SURFACE } from "@/design-system/components/Card";
import { Price } from "@/design-system/components/Price";
import type { CartQuote } from "@/features/cart";
import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { formatNumber } from "@/shared/lib/format";

/**
 * Récapitulatif de la commande (03 §2.6, colonne « Votre commande ») : chaque ligne du devis
 * (miniature, nom, prix unitaire × quantité, sous-total), puis total, acompte et reste à la
 * livraison. Les montants viennent du devis recalculé par le serveur.
 */
export function OrderSummary({ quote }: { quote: CartQuote }) {
  const { t } = useTranslation("checkout");
  const language = useLanguage();
  const titleId = useId();
  const remaining = quote.total_amount - quote.deposit_amount;

  return (
    <section
      aria-labelledby={titleId}
      className={cn(CARD_SURFACE, "flex h-fit flex-col gap-4 p-5")}
    >
      <h2 id={titleId} className="text-lg font-bold text-text">
        {t("summary.title")}
      </h2>

      <ul className="flex flex-col divide-y divide-border">
        {quote.items.map((line) => (
          <li key={line.product_id} className="flex items-center gap-3 py-3 first:pt-0">
            <span className="size-12 shrink-0 overflow-hidden rounded-md bg-surface-sunken">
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
                  <ImageOff aria-hidden="true" className="size-4" />
                </span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm text-text">{line.name}</p>
              <p className="text-xs text-text-secondary">
                <Price amount={line.unit_price} /> × {line.quantity}
              </p>
            </div>
            <Price amount={line.line_total} className="text-sm font-semibold text-text" />
          </li>
        ))}
      </ul>

      <dl className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-text-secondary">{t("summary.total")}</dt>
          <dd>
            <Price amount={quote.total_amount} className="font-semibold text-text" />
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-text-secondary">
            {t("summary.deposit", { percent: formatNumber(quote.deposit_percent, language) })}
          </dt>
          <dd>
            <Price amount={quote.deposit_amount} className="font-semibold text-text" />
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-text-secondary">{t("summary.remaining")}</dt>
          <dd>
            <Price amount={remaining} className="text-text" />
          </dd>
        </div>
      </dl>
    </section>
  );
}
