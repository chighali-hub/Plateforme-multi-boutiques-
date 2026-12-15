import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { CardGridSkeleton } from "@/design-system/components/CardGridSkeleton";
import { EmptyState } from "@/design-system/components/EmptyState";
import { ErrorState } from "@/design-system/components/ErrorState";
import { LoadingState } from "@/design-system/components/LoadingState";
import { type PublicShopCard, ShopCard } from "@/design-system/components/ShopCard";
import { EmptySearchIllustration } from "@/design-system/illustrations/EmptySearchIllustration";
import { EmptyShopsIllustration } from "@/design-system/illustrations/EmptyShopsIllustration";
import { apiGet } from "@/shared/api/http";
import { qk } from "@/shared/api/queryKeys";
import { useLanguage } from "@/shared/i18n";

import type { usePublicShops } from "../api";

export interface ShopResultsProps {
  /** Résultat de {@link usePublicShops}. */
  query: ReturnType<typeof usePublicShops>;
  /** État vide : accueil (« les premières arrivent ») ou recherche (« aucun résultat »). */
  variant: "home" | "search";
}

/**
 * Grille de boutiques avec ses états (10 §2, §4) : squelettes au premier chargement, état
 * d'erreur avec « Réessayer », état vide selon le contexte, puis la grille et « Voir plus »
 * (07 §6). Chaque carte précharge la page de sa boutique au survol et au focus (02, phase 5).
 */
export function ShopResults({ query, variant }: ShopResultsProps) {
  const { t } = useTranslation("public-shops");
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    query;

  if (isPending) {
    return (
      <LoadingState label={t("results.loading")}>
        <CardGridSkeleton variant="shop" className="grid-cols-1 sm:grid-cols-2" />
      </LoadingState>
    );
  }

  if (isError) {
    return <ErrorState announce onRetry={() => void refetch()} />;
  }

  const shops = data.pages.flatMap((page) => page.results);
  if (shops.length === 0) {
    return variant === "home" ? (
      <EmptyState
        illustration={<EmptyShopsIllustration />}
        title={t("home.emptyTitle")}
        description={t("home.emptyText")}
      />
    ) : (
      <EmptyState
        illustration={<EmptySearchIllustration />}
        title={t("search.emptyTitle")}
        description={t("search.emptyText")}
      />
    );
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <ul className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {shops.map((shop) => (
          <li key={shop.slug}>
            <PrefetchShopCard shop={shop} />
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <Button variant="outline" loading={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          {t("results.more")}
        </Button>
      )}
    </div>
  );
}

/** Carte de boutique qui précharge sa page au survol et au focus (sans la bloquer au clic). */
function PrefetchShopCard({ shop }: { shop: PublicShopCard }) {
  const queryClient = useQueryClient();
  const lang = useLanguage();

  function prefetch() {
    void queryClient.prefetchQuery({
      queryKey: qk.publicShop(shop.slug),
      queryFn: () =>
        apiGet("/public/shops/{slug}/", { path: { slug: shop.slug }, query: { lang } }),
      staleTime: 60_000,
    });
  }

  return (
    <div onMouseEnter={prefetch} onFocus={prefetch}>
      <ShopCard shop={shop} />
    </div>
  );
}
