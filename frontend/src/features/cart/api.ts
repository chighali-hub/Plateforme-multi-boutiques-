/**
 * Devis du panier (phase 7) : `POST /public/shops/{slug}/cart/quote/`. Le serveur recalcule les
 * prix depuis la base (ceux du client sont ignorés) et renvoie les lignes à jour, le total,
 * l'acompte, les banques et les produits devenus indisponibles. La langue fait partie de la clé :
 * un changement de langue recharge les noms traduits (07-integration-api.md §3).
 */
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { apiPost } from "@/shared/api/http";
import { qk } from "@/shared/api/queryKeys";
import { useLanguage } from "@/shared/i18n";

import type { CartLine } from "./store";

/** Recalcule le devis du panier d'une boutique. Désactivé quand le panier est vide. */
export function useCartQuote(
  slug: string,
  items: readonly CartLine[],
  { enabled = true }: { enabled?: boolean } = {},
) {
  const lang = useLanguage();
  return useQuery({
    queryKey: qk.cartQuote(slug, items, lang),
    queryFn: () =>
      apiPost(
        "/public/shops/{slug}/cart/quote/",
        { items: items.map((line) => ({ product_id: line.product_id, quantity: line.quantity })) },
        { path: { slug }, query: { lang } },
      ),
    // Le devis dépend du contenu courant du panier : pas de fraîcheur à conserver.
    staleTime: 0,
    // Garde le devis précédent affiché pendant qu'un changement de quantité se recalcule.
    placeholderData: keepPreviousData,
    enabled: enabled && items.length > 0,
  });
}
