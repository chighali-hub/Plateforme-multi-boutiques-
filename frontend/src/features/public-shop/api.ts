/**
 * Données de la fonctionnalité « public-shop » : page boutique et fiche produit (07 §2, §6).
 * Hooks TanStack Query sur le client typé. La langue active fait partie des clés : un changement
 * de langue recharge les contenus traduits (07 §3). La page boutique partage la clé
 * `qk.publicShop(slug, lang)` déjà chauffée par le préchargement de l'accueil (phase 5).
 */
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { apiGet } from "@/shared/api/http";
import { qk } from "@/shared/api/queryKeys";
import { useLanguage } from "@/shared/i18n";

import type { ShopProductFilters } from "./filters";

/** Produits par page (défaut de l'API, 03 §2.3). */
export const PRODUCTS_PAGE_SIZE = 24;

/** Coordonnées, design, catégories et bornes de prix d'une boutique (`GET /public/shops/{slug}/`). */
export function usePublicShop(slug: string) {
  const lang = useLanguage();
  return useQuery({
    queryKey: qk.publicShop(slug, lang),
    queryFn: () => apiGet("/public/shops/{slug}/", { path: { slug }, query: { lang } }),
    staleTime: 60_000,
  });
}

/**
 * Grille de produits d'une boutique (`GET /public/shops/{slug}/products/`), en pages « Voir plus »
 * (`useInfiniteQuery`, 07 §6). Les filtres se combinent et font partie de la clé : changer un
 * filtre repart de la page 1. Les pages précédentes restent affichées pendant qu'un nouveau filtre
 * se charge (`keepPreviousData`), pour éviter un clignotement de la grille.
 */
export function useShopProducts(
  slug: string,
  filters: ShopProductFilters,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const lang = useLanguage();
  return useInfiniteQuery({
    queryKey: qk.publicShopProducts(slug, { ...filters, lang }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      apiGet("/public/shops/{slug}/products/", {
        path: { slug },
        query: {
          lang,
          page: pageParam,
          page_size: PRODUCTS_PAGE_SIZE,
          category: filters.category,
          uncategorized: filters.uncategorized ? "true" : undefined,
          min_price: filters.minPrice,
          max_price: filters.maxPrice,
          search: filters.search,
          ordering: filters.ordering,
        },
      }),
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.next ? lastPageParam + 1 : undefined,
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Fiche d'un produit (`GET /public/shops/{slug}/products/{id}/`). */
export function usePublicProduct(slug: string, id: number, { enabled = true } = {}) {
  const lang = useLanguage();
  return useQuery({
    queryKey: qk.publicProduct(slug, id, lang),
    queryFn: () =>
      apiGet("/public/shops/{slug}/products/{id}/", { path: { slug, id }, query: { lang } }),
    staleTime: 60_000,
    enabled,
  });
}
