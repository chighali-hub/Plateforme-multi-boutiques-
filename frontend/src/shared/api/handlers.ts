/** Réponses MSW communes, sans fonctionnalité propre (05 §5), assemblées dans src/test/server.ts. */
import { http, HttpResponse } from "msw";

export const apiHandlers = [
  http.get("*/api/v1/health/", () => HttpResponse.json({ status: "ok" })),
];
