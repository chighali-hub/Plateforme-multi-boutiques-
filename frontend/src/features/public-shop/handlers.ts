/**
 * Réponses MSW par défaut de « public-shop » (05 §5), assemblées dans src/test/server.ts.
 * Un test précise ses propres données avec `server.use(...)`. Déclarées avant « public-shops »
 * pour que la page boutique reçoive une vraie boutique (celui-ci renvoie un objet complet, là où
 * le gestionnaire de préchargement de l'accueil renvoie un objet vide).
 */
import { http, HttpResponse } from "msw";

import {
  makePublicProductDetail,
  makePublicProductPage,
  makePublicShopDetail,
} from "@/test/factories";

export const publicShopHandlers = [
  http.get("*/api/v1/public/shops/:slug/products/:id/", () =>
    HttpResponse.json(makePublicProductDetail()),
  ),
  http.get("*/api/v1/public/shops/:slug/products/", () =>
    HttpResponse.json(makePublicProductPage([])),
  ),
  http.get("*/api/v1/public/shops/:slug/", () => HttpResponse.json(makePublicShopDetail())),
];
