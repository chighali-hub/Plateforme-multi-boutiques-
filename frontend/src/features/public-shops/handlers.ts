/**
 * Réponses MSW par défaut de « public-shops » (05 §5), assemblées dans src/test/server.ts.
 * Un test précise ses propres données avec `server.use(...)`.
 */
import { http, HttpResponse } from "msw";

import { makePublicShopCard, makePublicShopPage } from "@/test/factories";

export const publicShopsHandlers = [
  http.get("*/api/v1/public/shops/suggest/", () => HttpResponse.json([])),
  http.get("*/api/v1/public/shops/", () =>
    HttpResponse.json(
      makePublicShopPage([makePublicShopCard(), makePublicShopCard(), makePublicShopCard()]),
    ),
  ),
];
