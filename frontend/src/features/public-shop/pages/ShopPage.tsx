import { useTranslation } from "react-i18next";
import { Outlet, useNavigationType, useParams, useSearchParams } from "react-router";

import { CardGridSkeleton } from "@/design-system/components/CardGridSkeleton";
import { ErrorState } from "@/design-system/components/ErrorState";
import { LoadingState } from "@/design-system/components/LoadingState";
import { Skeleton } from "@/design-system/components/Skeleton";
import { CartButton } from "@/features/cart";
import { ApiError } from "@/shared/api/errors";
import { useDynamicPageTitle } from "@/shared/routing";

import { usePublicShop, useShopProducts } from "../api";
import { CategoryChips } from "../components/CategoryChips";
import { ProductGrid } from "../components/ProductGrid";
import { ShopFilters } from "../components/ShopFilters";
import { ShopHeader } from "../components/ShopHeader";
import { ShopNotFound } from "../components/ShopNotFound";
import { clearFilters, hasActiveFilters, parseShopFilters } from "../filters";
import { resolveLayout } from "../layout";
import { shopColors } from "../theme";
import type { ProductOutletContext } from "../types";

/**
 * Page d'une boutique `/boutiques/:slug` (03 §2.3). Elle est aussi la route parente de la fiche
 * produit : quand la fiche s'ouvre en fenêtre (clic depuis la grille), la boutique reste affichée
 * derrière, avec ses filtres ; à l'ouverture directe de la fiche, la boutique s'efface et la fiche
 * occupe la page. Le type de navigation (« PUSH » = clic) décide, et est transmis à la fiche.
 */
export function ShopPage() {
  const { slug = "", id } = useParams();
  const navigationType = useNavigationType();
  const onProduct = id !== undefined;
  const isModal = onProduct && navigationType === "PUSH";
  const showShop = !onProduct || isModal;

  return (
    <>
      {showShop && <ShopContent slug={slug} />}
      <Outlet context={{ isModal } satisfies ProductOutletContext} />
    </>
  );
}

function ShopContent({ slug }: { slug: string }) {
  const { t } = useTranslation("public-shop");
  const [params, setParams] = useSearchParams();
  const filters = parseShopFilters(params);
  const shopQuery = usePublicShop(slug);
  const productsQuery = useShopProducts(slug, filters, { enabled: shopQuery.isSuccess });
  // Onglet : « Aicha Mode · Plateforme multi-boutiques » une fois la boutique chargée.
  useDynamicPageTitle(shopQuery.data?.name, 1);

  if (shopQuery.isPending) {
    return (
      <LoadingState label={t("shop.loading")}>
        <div className="flex flex-col gap-6">
          <Skeleton shape="block" className="h-44 w-full rounded-2xl" />
          <CardGridSkeleton variant="product" />
        </div>
      </LoadingState>
    );
  }

  if (shopQuery.error) {
    if (shopQuery.error instanceof ApiError && shopQuery.error.status === 404) {
      return <ShopNotFound />;
    }
    return <ErrorState announce onRetry={() => void shopQuery.refetch()} />;
  }

  const shop = shopQuery.data;
  const colors = shopColors(shop.primary_color, shop.accent_color);
  const layout = resolveLayout(shop.theme?.layout);

  const productsError = productsQuery.error;
  let priceError: string | undefined;
  if (productsError instanceof ApiError && productsError.status === 400) {
    priceError =
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
        ? t("filters.price.invalidRange")
        : t("filters.price.invalid");
  }

  const resetFilters = () => setParams((prev) => clearFilters(prev));

  return (
    <div
      style={colors.style}
      data-shop-colors={colors.custom ? "" : undefined}
      className="flex flex-col gap-6"
    >
      {/* Panier de la boutique : épinglé en haut, côté « fin », au fil du défilement (03 §2.5). */}
      <div className="pointer-events-none sticky top-4 z-30 -mb-6 flex justify-end">
        <CartButton slug={slug} className="pointer-events-auto shadow-md" />
      </div>

      <ShopHeader shop={shop} custom={colors.custom} />

      {shop.has_multiple_categories && (
        <CategoryChips
          categories={shop.categories}
          hasUncategorized={shop.has_uncategorized_products}
          selected={{ category: filters.category, uncategorized: filters.uncategorized }}
          custom={colors.custom}
        />
      )}

      <ShopFilters priceError={priceError} priceRange={shop.price_range} />

      <ProductGrid
        query={productsQuery}
        slug={slug}
        layout={layout}
        filtersActive={hasActiveFilters(filters)}
        onResetFilters={resetFilters}
      />
    </div>
  );
}
