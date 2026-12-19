/**
 * Réponses MSW par défaut de « cart » (05 §5), assemblées dans src/test/server.ts. Par défaut, le
 * devis renvoie les lignes demandées recalculées (total cohérent, rien d'indisponible) ; un test
 * précise un autre cas avec `server.use(...)`.
 */
import { http, HttpResponse } from "msw";

import { makeCartQuote, makeCartQuoteLine } from "@/test/factories";

interface QuoteBody {
  items: { product_id: number; quantity: number }[];
}

export const cartHandlers = [
  http.post("*/api/v1/public/shops/:slug/cart/quote/", async ({ request }) => {
    const body = (await request.json()) as QuoteBody;
    const items = body.items.map((item) =>
      makeCartQuoteLine({ product_id: item.product_id, quantity: item.quantity }),
    );
    return HttpResponse.json(makeCartQuote({ items }));
  }),
];
