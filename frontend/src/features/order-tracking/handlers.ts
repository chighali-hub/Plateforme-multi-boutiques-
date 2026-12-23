/**
 * Réponses MSW par défaut de « order-tracking » (05 §5), assemblées dans src/test/server.ts.
 * Par défaut, le suivi renvoie une commande ; un test précise un autre cas avec `server.use(...)`.
 */
import { http, HttpResponse } from "msw";

import { makeTrackResponse } from "@/test/factories";

export const orderTrackingHandlers = [
  http.post("*/api/v1/public/orders/track/", () => HttpResponse.json(makeTrackResponse())),
];
