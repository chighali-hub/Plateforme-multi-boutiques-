/**
 * Données de la fonctionnalité « public-shops » : Accueil et recherche (07 §2, §6).
 * Hooks TanStack Query sur le client typé ; la langue active fait partie des clés, donc un
 * changement de langue recharge les contenus traduits (07 §3).
 */
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { apiGet } from "@/shared/api/http";
import { qk } from "@/shared/api/queryKeys";
import { useLanguage } from "@/shared/i18n";

/** Boutiques par page sur l'accueil et les résultats (03 §2.1, défaut de l'API). */
export const SHOPS_PAGE_SIZE = 24;
/** La recherche et les suggestions sont ignorées sous ce nombre de caractères (03 §2.1). */
export const SEARCH_MIN_LENGTH = 2;
/** Au-delà, l'API répond `400` (03-reference-api.md, `GET /public/shops/`). */
export const SEARCH_MAX_LENGTH = 100;

/** Texte de recherche nettoyé, ou `undefined` s'il est vide (pour ne pas l'envoyer à l'API). */
function normalizeSearch(search: string | undefined): string | undefined {
  const trimmed = search?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Grille de boutiques de l'accueil (`GET /public/shops/`), en pages « Voir plus »
 * (`useInfiniteQuery`, 07 §6). Avec `search`, la même liste triée par pertinence sert les
 * résultats de recherche (03 §2.2).
 */
export function usePublicShops(search?: string, { enabled = true }: { enabled?: boolean } = {}) {
  const lang = useLanguage();
  const normalized = normalizeSearch(search);
  return useInfiniteQuery({
    queryKey: qk.publicShops({ search: normalized ?? "", lang }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      apiGet("/public/shops/", {
        query: { lang, page: pageParam, page_size: SHOPS_PAGE_SIZE, search: normalized },
      }),
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.next ? lastPageParam + 1 : undefined,
    enabled,
  });
}

/**
 * Suggestions pendant la frappe (`GET /public/shops/suggest/`, 03 §2.1). Désactivée sous
 * {@link SEARCH_MIN_LENGTH} caractères ; garde les suggestions précédentes affichées pendant
 * qu'on récupère les suivantes, pour ne pas vider la liste à chaque touche.
 */
export function useShopSuggestions(query: string) {
  const lang = useLanguage();
  const q = query.trim();
  return useQuery({
    queryKey: ["public", "shops", "suggest", { q, lang }] as const,
    queryFn: () => apiGet("/public/shops/suggest/", { query: { q, lang } }),
    enabled: q.length >= SEARCH_MIN_LENGTH,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}
