import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Button } from "@/design-system/components/Button";
import { buttonVariants } from "@/design-system/components/buttonVariants";
import { CardGridSkeleton } from "@/design-system/components/CardGridSkeleton";
import { EmptyState } from "@/design-system/components/EmptyState";
import { ErrorState } from "@/design-system/components/ErrorState";
import { InlineError } from "@/design-system/components/InlineError";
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
  /** Texte cherché : état vide « Aucun résultat pour… ». Absent sur l'accueil. */
  searchTerm?: string;
}

/**
 * Grille de boutiques avec ses états (10 §2, §4) : squelettes au premier chargement, état
 * d'erreur avec « Réessayer », état vide selon le contexte, puis la grille et « Voir plus »
 * (07 §6). Une erreur n'efface jamais des boutiques déjà affichées. Chaque carte précharge la page de sa boutique au survol et au focus (02, phase 5).
 */
export function ShopResults({ query, searchTerm }: ShopResultsProps) {
  const { t } = useTranslation("public-shops");
  const { t: tCommon } = useTranslation();
  const {
    data,
    isPending,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = query;

  if (isPending) {
    return (
      <LoadingState label={t("results.loading")}>
        <CardGridSkeleton variant="shop" className="grid-cols-1 sm:grid-cols-2" />
      </LoadingState>
    );
  }

  // `isError` est vrai aussi quand « Voir plus » ou un rechargement en arrière-plan échoue alors
  // que des pages sont déjà là : seule l'absence de données remplace la grille.
  if (!data) {
    return <ErrorState announce onRetry={() => void refetch()} />;
  }

  const shops = data.pages.flatMap((page) => page.results);
  if (shops.length === 0) {
    return searchTerm === undefined ? (
      <EmptyState
        illustration={<EmptyShopsIllustration />}
        title={t("home.emptyTitle")}
        description={t("home.emptyText")}
        action={
          <Link to="/creer-ma-boutique" className={buttonVariants({ variant: "secondary" })}>
            {t("home.merchantCta")}
          </Link>
        }
      />
    ) : (
      <EmptyState
        illustration={<EmptySearchIllustration />}
        title={t("search.emptyTitle", { query: searchTerm })}
        description={t("search.emptyText")}
        action={
          <Link to="/recherche" className={buttonVariants({ variant: "outline" })}>
            {t("search.clear")}
          </Link>
        }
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
      {isFetchNextPageError && !isFetchingNextPage && (
        <InlineError variant="form">{t("results.moreError")}</InlineError>
      )}
      {hasNextPage && (
        <Button variant="outline" loading={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          {isFetchNextPageError ? tCommon("states.retry") : t("results.more")}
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
      queryKey: qk.publicShop(shop.slug, lang),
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
