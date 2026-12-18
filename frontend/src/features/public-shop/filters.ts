/**
 * Filtres de la page boutique (03 §2.3) : ils vivent **dans l'URL**, source unique de vérité.
 * Mettre un filtre dans l'URL le rend partageable et conservé au retour arrière (le bouton
 * « précédent » restaure l'URL, donc les contrôles). Ce module traduit l'URL en filtres typés
 * et construit la prochaine URL quand un contrôle change.
 */

/** Tris acceptés par l'API (`GET /public/shops/{slug}/products/`, `ordering`). */
export const ORDERINGS = ["-published_at", "price", "-price"] as const;
export type Ordering = (typeof ORDERINGS)[number];

/** Noms des paramètres d'URL (ceux de l'API pour les prix, pour rester lisibles dans la barre). */
export const PARAM = {
  category: "category",
  uncategorized: "uncategorized",
  minPrice: "min_price",
  maxPrice: "max_price",
  search: "search",
  ordering: "ordering",
} as const;

/** Un filtre de prix ou de recherche est ignoré par l'API en dessous de ces bornes. */
export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_LENGTH = 100;

export interface ShopProductFilters {
  /** Identifiant d'une catégorie de la boutique. */
  category?: number;
  /** Produits sans catégorie (exclusif de `category`). */
  uncategorized?: boolean;
  minPrice?: number;
  maxPrice?: number;
  /** Recherche dans la boutique, nettoyée (au moins {@link SEARCH_MIN_LENGTH} caractères). */
  search?: string;
  ordering?: Ordering;
}

function nonNegativeInt(raw: string | null): number | undefined {
  if (raw === null) return undefined;
  const value = Number(raw);
  return Number.isInteger(value) && value >= 0 ? value : undefined;
}

function isOrdering(value: string | null): value is Ordering {
  return value !== null && (ORDERINGS as readonly string[]).includes(value);
}

/**
 * Filtres lus dans l'URL. Une valeur manifestement invalide (texte dans un prix, tri inconnu) est
 * ignorée plutôt que renvoyée à l'API ; en revanche `min_price > max_price`, deux nombres valides,
 * est transmis tel quel et c'est l'API qui répond `400` (message affiché sous le champ, 03 §2.3).
 */
export function parseShopFilters(params: URLSearchParams): ShopProductFilters {
  const categoryRaw = params.get(PARAM.category);
  const category =
    categoryRaw !== null && Number(categoryRaw) > 0 ? Number(categoryRaw) : undefined;
  const uncategorized = category === undefined && params.get(PARAM.uncategorized) === "true";
  const search = params.get(PARAM.search)?.trim();
  const ordering = params.get(PARAM.ordering);
  return {
    category,
    uncategorized: uncategorized || undefined,
    minPrice: nonNegativeInt(params.get(PARAM.minPrice)),
    maxPrice: nonNegativeInt(params.get(PARAM.maxPrice)),
    search:
      search && search.length >= SEARCH_MIN_LENGTH ? search.slice(0, SEARCH_MAX_LENGTH) : undefined,
    ordering: isOrdering(ordering) ? ordering : undefined,
  };
}

/** Vrai si au moins un filtre est actif (pour proposer « Réinitialiser les filtres »). */
export function hasActiveFilters(filters: ShopProductFilters): boolean {
  return (
    filters.category !== undefined ||
    filters.uncategorized === true ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    filters.search !== undefined ||
    filters.ordering !== undefined
  );
}

/**
 * Nouvelle requête d'URL après des changements : une valeur `null` retire le paramètre. Chaque
 * changement remet la pagination au début (la grille « Voir plus » repart de la page 1, portée
 * par la clé de requête, donc rien à nettoyer ici).
 */
export function withParams(
  current: URLSearchParams,
  changes: Partial<Record<(typeof PARAM)[keyof typeof PARAM], string | null>>,
): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
  }
  return next;
}

/** Retire tous les filtres de produits (« Réinitialiser les filtres »). */
export function clearFilters(current: URLSearchParams): URLSearchParams {
  return withParams(current, {
    [PARAM.category]: null,
    [PARAM.uncategorized]: null,
    [PARAM.search]: null,
    [PARAM.minPrice]: null,
    [PARAM.maxPrice]: null,
    [PARAM.ordering]: null,
  });
}

/** Passe à une catégorie (ou « tout » / « sans catégorie »), en gardant les autres filtres. */
export function withCategory(
  current: URLSearchParams,
  selection: { category?: number; uncategorized?: boolean },
): URLSearchParams {
  return withParams(current, {
    category: selection.category !== undefined ? String(selection.category) : null,
    uncategorized: selection.uncategorized ? "true" : null,
  });
}
