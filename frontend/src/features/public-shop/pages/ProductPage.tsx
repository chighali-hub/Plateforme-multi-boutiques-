import { useNavigate, useOutletContext, useParams } from "react-router";

import { ProductModal } from "../components/ProductModal";
import { ProductPageView } from "../components/ProductPageView";
import type { ProductOutletContext } from "../types";

/**
 * Route `/boutiques/:slug/produits/:id` (03 §2.4). La page boutique reste la route parente : selon
 * le contexte qu'elle fournit, la fiche s'affiche en fenêtre (venue de la grille, la boutique
 * reste derrière) ou en page pleine (ouverture directe ou partage). La route est la même dans les
 * deux cas, donc toujours partageable.
 */
export function ProductPage() {
  const { slug = "", id = "" } = useParams();
  const navigate = useNavigate();
  const { isModal } = useOutletContext<ProductOutletContext>();
  const productId = Number(id);

  return isModal ? (
    <ProductModal slug={slug} id={productId} onClose={() => void navigate(-1)} />
  ) : (
    <ProductPageView slug={slug} id={productId} />
  );
}
