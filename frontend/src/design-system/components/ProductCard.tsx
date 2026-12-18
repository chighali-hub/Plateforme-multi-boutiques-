import { ImageOff, Minus, Plus, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import type { Amount } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";

import { Button } from "./Button";
import { CARD_SURFACE } from "./Card";
import { Price } from "./Price";

/** Champs utiles d'un produit public (`GET /public/shops/{slug}/products/`). */
export interface ProductCardData {
  id: number;
  name: string;
  price: Amount;
  /** Miniature WebP de l'API ; `null` tant qu'aucune image n'est enregistrée. */
  thumbnail_url: string | null;
}

export interface ProductCardProps {
  product: ProductCardData;
  /** Page du produit. */
  to: string;
  /** Quantité dans le panier : 0 affiche « Ajouter », au-delà le sélecteur de quantité. */
  quantity?: number;
  onAdd?: () => void;
  /** Nouvelle quantité ; 0 retire le produit du panier. */
  onQuantityChange?: (quantity: number) => void;
  /** Quantité maximale (stock ou limite du panier). */
  maxQuantity?: number;
  /**
   * Affiche le bouton « Ajouter » (ou le sélecteur de quantité). Faux pour une carte de simple
   * parcours, sans panier : le pied ne montre alors que le prix (phase 6, le panier arrive en
   * phase 7). Vrai par défaut.
   */
  showAdd?: boolean;
  headingLevel?: 2 | 3 | 4 | 5;
  className?: string;
}

/**
 * Carte d'un produit (09 §9.2) : image carrée (miniature, chargement différé), nom sur 2 lignes,
 * prix en gras, bouton « Ajouter » qui devient un sélecteur de quantité une fois le produit dans
 * le panier. Image et nom forment un seul lien vers la fiche ; les boutons restent à part (pas
 * d'élément interactif dans un lien).
 */
export function ProductCard({
  product,
  to,
  quantity = 0,
  onAdd,
  onQuantityChange,
  maxQuantity,
  showAdd = true,
  headingLevel = 3,
  className,
}: ProductCardProps) {
  const { t } = useTranslation();
  const Heading = `h${headingLevel}` as const;
  const name = product.name;
  const atMax = maxQuantity !== undefined && quantity >= maxQuantity;
  return (
    <article className={cn(CARD_SURFACE, "flex flex-col overflow-hidden", className)}>
      <Link
        to={to}
        className="group flex flex-col focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="relative block aspect-square overflow-hidden bg-surface-sunken">
          {product.thumbnail_url ? (
            <img
              src={product.thumbnail_url}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover transition-transform duration-(--duration-normal) ease-standard motion-safe:group-hover:scale-[1.03]"
            />
          ) : (
            <span className="grid size-full place-items-center text-text-secondary">
              <ImageOff aria-hidden="true" className="size-8" />
              <span className="sr-only">{t("card.noImage")}</span>
            </span>
          )}
        </span>
        <Heading className="line-clamp-2 min-h-[2lh] px-4 pt-3 text-sm font-medium text-text group-hover:underline">
          {name}
        </Heading>
      </Link>
      <div className="mt-auto flex items-center justify-between gap-2 px-4 pt-2 pb-4">
        <Price amount={product.price} className="text-base font-bold text-text" />
        {!showAdd ? null : quantity > 0 ? (
          <div
            role="group"
            aria-label={t("card.quantity", { name })}
            className="flex items-center gap-1"
          >
            <Button
              variant="outline"
              size="sm"
              className="size-9 px-0 sm:size-8"
              aria-label={t("card.decrease", { name })}
              onClick={() => onQuantityChange?.(quantity - 1)}
            >
              <Minus aria-hidden="true" />
            </Button>
            <output
              aria-live="polite"
              className="min-w-6 text-center text-sm font-semibold tabular-nums"
            >
              {quantity}
            </output>
            <Button
              variant="outline"
              size="sm"
              className="size-9 px-0 sm:size-8"
              aria-label={t("card.increase", { name })}
              disabled={atMax}
              onClick={() => onQuantityChange?.(quantity + 1)}
            >
              <Plus aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <Button size="sm" aria-label={t("card.addNamed", { name })} onClick={onAdd}>
            <ShoppingBag aria-hidden="true" />
            {t("card.add")}
          </Button>
        )}
      </div>
    </article>
  );
}
