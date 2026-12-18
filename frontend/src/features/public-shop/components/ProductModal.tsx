import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { DetailSkeleton } from "@/design-system/components/DetailSkeleton";
import { Dialog } from "@/design-system/components/Dialog";
import { ErrorState } from "@/design-system/components/ErrorState";
import { ApiError } from "@/shared/api/errors";
import { useDynamicPageTitle } from "@/shared/routing";

import { usePublicProduct, usePublicShop } from "../api";
import { ProductBody } from "./ProductBody";
import { ProductUnavailable } from "./ProductUnavailable";

/**
 * Fiche produit en **fenêtre** (03 §2.4), ouverte depuis la grille : la route reste
 * `/boutiques/:slug/produits/:id`, donc partageable. Le titre de la fenêtre porte le nom du produit
 * (ou l'état en cours). Fermer la fenêtre (Échap, voile, croix) revient à la boutique, filtres
 * conservés.
 */
export function ProductModal({
  slug,
  id,
  onClose,
}: {
  slug: string;
  id: number;
  onClose: () => void;
}) {
  const { t } = useTranslation("public-shop");
  const { t: tCommon } = useTranslation();
  const shopQuery = usePublicShop(slug);
  const productQuery = usePublicProduct(slug, id);
  const product = productQuery.data;
  const notFound = productQuery.error instanceof ApiError && productQuery.error.status === 404;
  // Onglet : nom du produit, devant celui de la boutique quand la fiche est en fenêtre.
  useDynamicPageTitle(product?.name, 2);

  const title = product
    ? product.name
    : notFound
      ? t("product.unavailableTitle")
      : t("product.loading");

  return (
    <Dialog
      open
      size="lg"
      title={title}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {productQuery.isPending ? (
        <DetailSkeleton />
      ) : notFound ? (
        <ProductUnavailable
          action={
            <Button variant="outline" onClick={onClose}>
              {tCommon("overlay.close")}
            </Button>
          }
        />
      ) : productQuery.error || !product ? (
        <ErrorState announce onRetry={() => void productQuery.refetch()} />
      ) : (
        <ProductBody slug={slug} product={product} shop={shopQuery.data} />
      )}
    </Dialog>
  );
}
