/**
 * Les quatre mises en page d'une boutique (03 §2.3). La boutique choisit `theme.layout` ; le
 * front l'applique à la grille de produits. Chaque mise en page garde la même `ProductCard` du
 * système de design : seules la densité de la grille, l'espacement, le style des cartes et la mise
 * en avant du premier produit changent, pour rester lisible dans les deux langues et robuste.
 */
export const SHOP_LAYOUTS = ["GRID", "LIST", "MAGAZINE", "MINIMAL"] as const;
export type ShopLayout = (typeof SHOP_LAYOUTS)[number];

export interface LayoutStyle {
  /** Classes de la grille (colonnes et espacement). */
  grid: string;
  /** Classes ajoutées à chaque carte (p. ex. cartes à plat en « minimal »). */
  cardClassName?: string;
  /** Met le premier produit en avant, sur toute la largeur (effet « magazine »). */
  featureFirst?: boolean;
}

const LAYOUTS: Record<ShopLayout, LayoutStyle> = {
  // Catalogue dense : jusqu'à quatre colonnes sur grand écran.
  GRID: { grid: "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" },
  // Grands produits, deux par ligne : parcours « liste ».
  LIST: { grid: "grid grid-cols-1 gap-4 sm:grid-cols-2" },
  // Premier produit mis en avant, puis trois colonnes espacées.
  MAGAZINE: { grid: "grid grid-cols-2 gap-5 sm:grid-cols-3", featureFirst: true },
  // Beaucoup d'air, cartes à plat (sans filet ni ombre).
  MINIMAL: {
    grid: "grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3",
    cardClassName: "border-transparent bg-transparent shadow-none",
  },
};

/** Style d'une mise en page ; repli sur `GRID` pour une valeur inconnue ou absente. */
export function resolveLayout(layout: string | null | undefined): LayoutStyle {
  return LAYOUTS[layout as ShopLayout] ?? LAYOUTS.GRID;
}
