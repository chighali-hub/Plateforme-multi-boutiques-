import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import type { components } from "@/shared/api/schema";
import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import {
  DARK_TEXT,
  ensureContrast,
  LIGHT_TEXT,
  normalizeHexColor,
  readableOn,
  shopCardPalette,
} from "@/shared/lib/color";
import { formatNumber } from "@/shared/lib/format";

export type PublicShopCard = components["schemas"]["PublicShopCard"];

export interface ShopCardProps {
  /** Élément de `GET /public/shops/`. */
  shop: PublicShopCard;
  /** Destination du lien ; par défaut la page publique de la boutique. */
  to?: string;
  /** Niveau du titre (3 par défaut, sous le titre de la grille). */
  headingLevel?: 2 | 3 | 4 | 5;
  className?: string;
}

/** Couleurs calculées de la carte, posées en variables CSS (valeurs choisies par la boutique). */
function shopColors(shop: PublicShopCard): CSSProperties | undefined {
  const primary = normalizeHexColor(shop.primary_color);
  if (!primary) return undefined;
  const { from, to, text } = shopCardPalette(primary);
  const accent = normalizeHexColor(shop.accent_color);
  // Puce du nombre de produits : couleur d'accent, assombrie si besoin, comme un bouton (§2.5).
  const chip = accent ? ensureContrast(accent) : LIGHT_TEXT;
  return {
    "--shop-from": from,
    "--shop-to": to,
    "--shop-ink": text,
    "--shop-logo-bg": LIGHT_TEXT,
    "--shop-logo-ink": DARK_TEXT,
    "--shop-chip": chip,
    "--shop-chip-ink": readableOn(chip),
  } as CSSProperties;
}

/**
 * Carte d'une boutique sur la page d'accueil (09 §9.2) : format 3:4, dégradé de la couleur de la
 * boutique, nom et description lisibles (texte calculé sur tout le dégradé, §2.5), logo dans un
 * carré blanc, puce « 280 produits ». Toute la carte est **un seul lien**, atteint par Tab.
 * Survol : montée de 4 px (sans mouvement si « réduire les animations »), ombre, logo à 103 %.
 */
export function ShopCard({ shop, to, headingLevel = 3, className }: ShopCardProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const Heading = `h${headingLevel}` as const;
  const style = shopColors(shop);
  const custom = style !== undefined;
  return (
    <Link
      to={to ?? `/boutiques/${shop.slug}`}
      style={style}
      data-shop-colors={custom ? "" : undefined}
      className={cn(
        "group flex aspect-3/4 flex-col justify-between gap-4 overflow-hidden rounded-2xl p-5 shadow-sm",
        custom
          ? "bg-linear-to-b from-(--shop-from) to-(--shop-to) text-(--shop-ink)"
          : "bg-primary text-primary-fg",
        // Survol (09 §7.3) : montée de 4 px, ombre sm → md, logo à 103 %, 320 ms.
        "transition-[translate,box-shadow] duration-(--duration-slow) ease-standard",
        "hover:shadow-md motion-safe:hover:-translate-y-1",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-2">
        <Heading className="text-2xl font-bold break-words">{shop.name}</Heading>
        {shop.description && <p className="line-clamp-2 text-sm">{shop.description}</p>}
      </div>
      <div className="flex items-end justify-between gap-3">
        <span
          className={cn(
            "grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl text-2xl font-bold",
            "transition-transform duration-(--duration-slow) ease-standard motion-safe:group-hover:scale-[1.03]",
            custom ? "bg-(--shop-logo-bg) text-(--shop-logo-ink)" : "bg-surface text-text",
          )}
        >
          {shop.logo_url ? (
            // Image décorative : le nom de la boutique est déjà dans le lien.
            <img
              src={shop.logo_url}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-contain p-1.5"
            />
          ) : (
            <span aria-hidden="true">{shop.name.trim().charAt(0).toUpperCase()}</span>
          )}
        </span>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap",
            custom ? "bg-(--shop-chip) text-(--shop-chip-ink)" : "bg-surface text-text",
          )}
        >
          {t("card.products", {
            count: shop.products_count,
            formatted: formatNumber(shop.products_count, language),
          })}
        </span>
      </div>
    </Link>
  );
}
