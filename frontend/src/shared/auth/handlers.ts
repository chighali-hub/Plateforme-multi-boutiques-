/**
 * Réponses MSW par défaut de l'authentification (05-regles-de-travail.md §5 : un fichier
 * `handlers.ts` par fonctionnalité, assemblés dans src/test/server.ts).
 *
 * Par défaut, personne n'est connecté : chaque test installe la session qu'il veut avec
 * `server.use(...)`.
 */
import { http, HttpResponse } from "msw";

const error = (status: number, code: string) =>
  HttpResponse.json({ error: { code, message: code, details: {} } }, { status });

export const authHandlers = [
  http.post("*/api/v1/auth/token/refresh/", () => error(401, "TOKEN_INVALID")),
  http.get("*/api/v1/auth/me/", () => error(401, "AUTHENTICATION_REQUIRED")),
  http.post("*/api/v1/auth/logout/", () => new HttpResponse(null, { status: 204 })),
  http.post("*/api/v1/auth/shop/login/", () => error(401, "INVALID_CREDENTIALS")),
  http.post("*/api/v1/auth/admin/login/", () => error(401, "INVALID_CREDENTIALS")),
];
