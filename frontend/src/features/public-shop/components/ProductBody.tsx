import { ImageOff, Phone, Tag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { buttonVariants } from "@/design-system/components/buttonVariants";
import { Price } from "@/design-system/components/Price";
import { WhatsAppButton } from "@/design-system/components/WhatsAppButton";
import { AddToCart } from "@/features/cart";
import { formatPhone, normalizePhone, telHref } from "@/shared/lib/phone";

import type { PublicProductDetail, PublicShopDetail } from "../types";

interface ProductBodyProps {
  slug: string;
  product: PublicProductDetail;
  /** Coordonnées pour « Appeler » et WhatsApp ; absentes tant que la boutique charge. */
  shop?: PublicShopDetail;
  /** Niveau du titre du nom ; absent dans la fenêtre (le titre de la fenêtre porte déjà le nom). */
  headingLevel?: 1 | 2;
}

/**
 * Contenu d'une fiche produit (03 §2.4), partagé par la page et la fenêtre : grande image, nom
 * (seulement en page), prix, catégorie (lien vers la boutique filtrée), description, puis boutons
 * **Appeler** et **WhatsApp** (« Poser une question sur ce produit », message pré-rempli avec le
 * nom du produit).
 */
export function ProductBody({ slug, product, shop, headingLevel }: ProductBodyProps) {
  const { t } = useTranslation("public-shop");
  const { t: tCommon } = useTranslation();
  const Heading = headingLevel ? (`h${headingLevel}` as const) : null;
  const phone = shop ? normalizePhone(shop.phone) : null;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface-sunken">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <span className="grid size-full place-items-center text-text-secondary">
            <ImageOff aria-hidden="true" className="size-10" />
            <span className="sr-only">{tCommon("card.noImage")}</span>
          </span>
        )}
      </div>

      <div className="flex flex-col gap-4">
        {Heading && (
          <Heading className="text-2xl font-bold text-balance text-text">{product.name}</Heading>
        )}

        <Price amount={product.price} className="text-3xl font-bold text-text" />

        {product.category && (
          <Link
            to={{ pathname: `/boutiques/${slug}`, search: `?category=${product.category.id}` }}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-sunken hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Tag aria-hidden="true" className="size-3.5 shrink-0" />
            {product.category.name}
          </Link>
        )}

        {product.description && (
          <p className="text-sm/relaxed whitespace-pre-line text-text-secondary">
            {product.description}
          </p>
        )}

        <AddToCart slug={slug} productId={product.id} productName={product.name} />

        {shop && (
          <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:flex-wrap">
            {phone && (
              <a
                href={telHref(phone)}
                aria-label={tCommon("contact.call", { phone: formatPhone(phone) })}
                className={buttonVariants({ variant: "outline" })}
              >
                <Phone aria-hidden="true" />
                {t("header.call")}
              </a>
            )}
            <WhatsAppButton
              phone={shop.whatsapp}
              text={t("product.whatsappMessage", { name: product.name })}
            >
              {t("product.askQuestion")}
            </WhatsAppButton>
          </div>
        )}
      </div>
    </div>
  );
}
