/**
 * Réponses MSW par défaut de « public-shops » (05 §5), assemblées dans src/test/server.ts.
 * Un test précise ses propres données avec `server.use(...)`.
 */
import { http, HttpResponse } from "msw";

import { makePublicShopCard, makePublicShopPage } from "@/test/factories";

export const publicShopsHandlers = [
  http.get("*/api/v1/public/shops/suggest/", () => HttpResponse.json([])),
  // Préchargement de la page boutique au survol ou au focus d'une carte : contenu ignoré ici.
  http.get("*/api/v1/public/shops/:slug/", () => HttpResponse.json({})),
  http.get("*/api/v1/public/shops/", () =>
    HttpResponse.json(
      makePublicShopPage([makePublicShopCard(), makePublicShopCard(), makePublicShopCard()]),
    ),
  ),
];
