import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Breadcrumb } from "@/design-system/components/Breadcrumb";
import { buttonVariants } from "@/design-system/components/buttonVariants";
import { DetailSkeleton } from "@/design-system/components/DetailSkeleton";
import { ErrorState } from "@/design-system/components/ErrorState";
import { CartButton } from "@/features/cart";
import { ApiError } from "@/shared/api/errors";
import { useDynamicPageTitle } from "@/shared/routing";

import { usePublicProduct, usePublicShop } from "../api";
import { ProductBody } from "./ProductBody";
import { ProductUnavailable } from "./ProductUnavailable";

/**
 * Fiche produit en **page** (03 §2.4), à l'ouverture directe ou au partage du lien : fil d'Ariane
 * Accueil › boutique › produit, puis la grande image, le prix, la description et les contacts.
 */
export function ProductPageView({ slug, id }: { slug: string; id: number }) {
  const { t } = useTranslation("public-shop");
  const { t: tCommon } = useTranslation();
  const shopQuery = usePublicShop(slug);
  const productQuery = usePublicProduct(slug, id);
  const product = productQuery.data;
  const notFound = productQuery.error instanceof ApiError && productQuery.error.status === 404;
  // Onglet : nom du produit, devant celui de la boutique quand la fiche est en fenêtre.
  useDynamicPageTitle(product?.name, 2);

  const current = product?.name ?? t(notFound ? "product.unavailableTitle" : "product.loading");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <Breadcrumb
          items={[
            { label: tCommon("nav.home"), to: "/" },
            { label: shopQuery.data?.name ?? slug, to: `/boutiques/${slug}` },
            { label: current },
          ]}
        />
        <CartButton slug={slug} className="shrink-0" />
      </div>

      {productQuery.isPending ? (
        <DetailSkeleton />
      ) : notFound ? (
        <ProductUnavailable
          headingLevel={1}
          action={
            <Link to={`/boutiques/${slug}`} className={buttonVariants({ variant: "outline" })}>
              {t("product.backToShop")}
            </Link>
          }
        />
      ) : productQuery.error || !product ? (
        <ErrorState announce onRetry={() => void productQuery.refetch()} />
      ) : (
        <ProductBody slug={slug} product={product} shop={shopQuery.data} headingLevel={1} />
      )}
    </div>
  );
}
