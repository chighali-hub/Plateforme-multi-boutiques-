/**
 * Réponses MSW par défaut de « shop-auth » (05 §5), assemblées dans src/test/server.ts.
 */
import { http, HttpResponse } from "msw";

import { makePlatformInfo } from "@/test/factories";

export const shopAuthHandlers = [
  http.get("*/api/v1/public/platform-info/", () => HttpResponse.json(makePlatformInfo())),
];
