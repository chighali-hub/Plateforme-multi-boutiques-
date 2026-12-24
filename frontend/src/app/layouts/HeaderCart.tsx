import { lazy, Suspense } from "react";
import { useMatch } from "react-router";

// Chargé à la demande : le panier (tiroir, devis) n'entre pas dans le paquet initial (04 §7).
const CartButton = lazy(() =>
  import("@/features/cart/components/CartButton").then((module) => ({
    default: module.CartButton,
  })),
);

/**
 * Panier dans l'en-tête fixe du site public (03 §2.3) : affiché sur les pages d'une boutique (page,
 * fiche produit, paiement), puisque chaque boutique a son propre panier. Toujours visible pendant
 * le défilement. Son code et ses textes (espace « cart ») se chargent à part : l'en-tête ne
 * clignote pas.
 */
export function HeaderCart() {
  const match = useMatch({ path: "/boutiques/:slug", end: false });
  const slug = match?.params.slug;
  if (!slug) return null;
  return (
    <Suspense fallback={<span aria-hidden="true" className="size-10 sm:size-9" />}>
      <CartButton slug={slug} />
    </Suspense>
  );
}
