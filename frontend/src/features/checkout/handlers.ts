/**
 * Réponses MSW par défaut de « checkout » (05 §5), assemblées dans src/test/server.ts. Par défaut,
 * la soumission du paiement réussit (201) ; un test simule un autre cas avec `server.use(...)`.
 */
import { http, HttpResponse } from "msw";

import { makeOrderCreated } from "@/test/factories";

export const checkoutHandlers = [
  http.post("*/api/v1/public/shops/:slug/orders/", () =>
    HttpResponse.json(makeOrderCreated(), { status: 201 }),
  ),
];
