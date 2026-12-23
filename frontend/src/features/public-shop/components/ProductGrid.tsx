import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";

import { Button } from "@/design-system/components/Button";
import { CARD_SURFACE } from "@/design-system/components/Card";
import { CardGridSkeleton } from "@/design-system/components/CardGridSkeleton";
import { EmptyState } from "@/design-system/components/EmptyState";
import { ErrorState } from "@/design-system/components/ErrorState";
import { InlineError } from "@/design-system/components/InlineError";
import { LoadingState } from "@/design-system/components/LoadingState";
import { Price } from "@/design-system/components/Price";
import { ProductCard } from "@/design-system/components/ProductCard";
import { EmptyFiltersIllustration } from "@/design-system/illustrations/EmptyFiltersIllustration";
import { EmptyProductsIllustration } from "@/design-system/illustrations/EmptyProductsIllustration";
import { cart, CART_MAX_QUANTITY, useCartQuantity } from "@/features/cart";
import { apiGet } from "@/shared/api/http";
import { ApiError } from "@/shared/api/errors";
import { qk } from "@/shared/api/queryKeys";
import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";

import type { useShopProducts } from "../api";
import type { LayoutStyle } from "../layout";
import type { PublicProduct } from "../types";

export interface ProductGridProps {
  query: ReturnType<typeof useShopProducts>;
  slug: string;
  layout: LayoutStyle;
  /** Un filtre est actif : l'état vide propose de réinitialiser. */
  filtersActive: boolean;
  onResetFilters: () => void;
}

/**
 * Grille de produits d'une boutique avec ses états (10 §2, §4) : squelettes au premier chargement,
 * erreur avec « Réessayer », état vide selon qu'un filtre est actif ou non, filtre invalide (`400`)
 * géré à part (le message précis est sous le champ de prix). La grille suit la mise en page de la
 * boutique ; en « magazine », le premier produit est mis en avant. Chaque carte précharge sa fiche
 * au survol et porte le bouton « Ajouter » du panier (03 §2.5), relié au magasin du panier.
 */
export function ProductGrid({
  query,
  slug,
  layout,
  filtersActive,
  onResetFilters,
}: ProductGridProps) {
  const { t } = useTranslation("public-shop");
  const { t: tCommon } = useTranslation();
  const {
    data,
    isPending,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = query;

  if (isPending) {
    return (
      <LoadingState label={t("grid.loading")}>
        <CardGridSkeleton variant="product" />
      </LoadingState>
    );
  }

  // Aucune donnée encore affichée : une erreur remplace la grille. Un `400` vient d'un filtre
  // invalide (le message détaillé est sous le champ) ; les autres erreurs proposent « Réessayer ».
  if (!data) {
    if (error instanceof ApiError && error.status === 400) {
      return (
        <EmptyState
          illustration={<EmptyFiltersIllustration />}
          title={t("grid.invalidTitle")}
          description={t("grid.invalidText")}
          action={
            <Button variant="outline" onClick={onResetFilters}>
              {t("grid.reset")}
            </Button>
          }
        />
      );
    }
    return <ErrorState announce onRetry={() => void refetch()} />;
  }

  const products = data.pages.flatMap((page) => page.results);
  if (products.length === 0) {
    return filtersActive ? (
      <EmptyState
        illustration={<EmptyFiltersIllustration />}
        title={t("grid.emptyFilteredTitle")}
        description={t("grid.emptyFilteredText")}
        action={
          <Button variant="outline" onClick={onResetFilters}>
            {t("grid.reset")}
          </Button>
        }
      />
    ) : (
      <EmptyState
        illustration={<EmptyProductsIllustration />}
        title={t("grid.emptyTitle")}
        description={t("grid.emptyText")}
      />
    );
  }

  const featured = layout.featureFirst ? products[0] : undefined;
  const rest = featured ? products.slice(1) : products;

  return (
    <div className="flex flex-col items-center gap-6">
      <ul className={cn(layout.grid, "w-full")}>
        {featured && (
          <li className="col-span-full">
            <FeaturedProduct slug={slug} product={featured} />
          </li>
        )}
        {rest.map((product) => (
          <li key={product.id}>
            <PrefetchProductCard
              slug={slug}
              product={product}
              cardClassName={layout.cardClassName}
            />
          </li>
        ))}
      </ul>

      {isFetchNextPageError && !isFetchingNextPage && (
        <InlineError variant="form">{t("grid.moreError")}</InlineError>
      )}
      {hasNextPage && (
        <Button variant="outline" loading={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          {isFetchNextPageError ? tCommon("states.retry") : t("grid.more")}
        </Button>
      )}
    </div>
  );
}

/** Carte de produit qui précharge sa fiche au survol et au focus (fenêtre instantanée au clic). */
function PrefetchProductCard({
  slug,
  product,
  cardClassName,
}: {
  slug: string;
  product: PublicProduct;
  cardClassName?: string;
}) {
  const queryClient = useQueryClient();
  const language = useLanguage();
  const location = useLocation();
  const quantity = useCartQuantity(slug, product.id);
  // Chemin absolu (indépendant de la route courante, y compris derrière une fenêtre) + filtres
  // courants, pour que la grille derrière la fenêtre garde ses filtres.
  const to = `/boutiques/${slug}/produits/${product.id}${location.search}`;

  function prefetch() {
    void queryClient.prefetchQuery({
      queryKey: qk.publicProduct(slug, product.id, language),
      queryFn: () =>
        apiGet("/public/shops/{slug}/products/{id}/", {
          path: { slug, id: product.id },
          query: { lang: language },
        }),
      staleTime: 60_000,
    });
  }

  return (
    <div onMouseEnter={prefetch} onFocus={prefetch}>
      <ProductCard
        product={product}
        to={to}
        quantity={quantity}
        maxQuantity={CART_MAX_QUANTITY}
        onAdd={() => cart.add(slug, product.id)}
        onQuantityChange={(next) => cart.setQuantity(slug, product.id, next)}
        className={cardClassName}
      />
    </div>
  );
}

/** Produit mis en avant (mise en page « magazine ») : grande image et appel à voir la fiche. */
function FeaturedProduct({ slug, product }: { slug: string; product: PublicProduct }) {
  const { t } = useTranslation("public-shop");
  const location = useLocation();
  const to = `/boutiques/${slug}/produits/${product.id}${location.search}`;

  return (
    <Link
      to={to}
      className={cn(
        CARD_SURFACE,
        "group grid overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]",
      )}
    >
      <span className="relative block aspect-video overflow-hidden bg-surface-sunken sm:aspect-auto sm:h-full">
        {product.image_url && (
          <img
            src={product.image_url}
            alt=""
            decoding="async"
            className="size-full object-cover transition-transform duration-(--duration-normal) ease-standard motion-safe:group-hover:scale-[1.03]"
          />
        )}
      </span>
      <div className="flex flex-col justify-center gap-3 p-6">
        <span className="text-xs font-semibold tracking-wide text-primary uppercase">
          {t("grid.featured")}
        </span>
        <h3 className="text-xl font-bold text-balance text-text group-hover:underline">
          {product.name}
        </h3>
        <Price amount={product.price} className="text-2xl font-bold text-text" />
        <span className="text-sm font-medium text-primary">{t("grid.view")}</span>
      </div>
    </Link>
  );
}
