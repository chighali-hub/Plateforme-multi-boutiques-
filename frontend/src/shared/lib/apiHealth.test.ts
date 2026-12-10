import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/test/server";

import { API_BASE_URL, fetchApiStatus } from "./apiHealth";

// Exemple de test avec MSW : l'API est simulée au niveau réseau, le vrai `fetch` est appelé
// (06-strategie-de-tests.md §3, règle 2).
const HEALTH_URL = "*/api/v1/health/";

describe("état de l'API", () => {
  it("appelle /api/v1/health/ par défaut", async () => {
    const calls: string[] = [];
    server.use(
      http.get(HEALTH_URL, ({ request }) => {
        calls.push(new URL(request.url).pathname);
        return HttpResponse.json({ status: "ok" });
      }),
    );
    await fetchApiStatus();
    expect(API_BASE_URL).toBe("/api/v1");
    expect(calls).toEqual(["/api/v1/health/"]);
  });

  it("renvoie « ok » quand l'API répond status ok", async () => {
    server.use(http.get(HEALTH_URL, () => HttpResponse.json({ status: "ok" })));
    await expect(fetchApiStatus()).resolves.toBe("ok");
  });

  it("renvoie « unreachable » sur une réponse en erreur", async () => {
    server.use(
      http.get(HEALTH_URL, () =>
        HttpResponse.json(
          { error: { code: "SERVER_ERROR", message: "Erreur inattendue." } },
          { status: 500 },
        ),
      ),
    );
    await expect(fetchApiStatus()).resolves.toBe("unreachable");
  });

  it("renvoie « unreachable » sur un corps inattendu", async () => {
    server.use(http.get(HEALTH_URL, () => HttpResponse.json({ etat: "ok" })));
    await expect(fetchApiStatus()).resolves.toBe("unreachable");
  });

  it("renvoie « unreachable » si le réseau échoue", async () => {
    server.use(http.get(HEALTH_URL, () => HttpResponse.error()));
    await expect(fetchApiStatus()).resolves.toBe("unreachable");
  });
});
