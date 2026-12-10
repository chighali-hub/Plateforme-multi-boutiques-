import { describe, expect, it, vi } from "vitest";

import { API_BASE_URL, fetchApiStatus } from "./apiHealth";

const respond = (body: unknown, ok = true) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok, json: async () => body } as Response);

describe("état de l'API", () => {
  it("appelle /api/v1/health/ par défaut", async () => {
    const fetchMock = respond({ status: "ok" });
    await fetchApiStatus();
    expect(API_BASE_URL).toBe("/api/v1");
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/health/", { signal: undefined });
  });

  it("renvoie « ok » quand l'API répond status ok", async () => {
    respond({ status: "ok" });
    await expect(fetchApiStatus()).resolves.toBe("ok");
  });

  it("renvoie « unreachable » sur une réponse en erreur", async () => {
    respond({ status: "ok" }, false);
    await expect(fetchApiStatus()).resolves.toBe("unreachable");
  });

  it("renvoie « unreachable » sur un corps inattendu", async () => {
    respond({ etat: "ok" });
    await expect(fetchApiStatus()).resolves.toBe("unreachable");
  });

  it("renvoie « unreachable » si le réseau échoue", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("réseau"));
    await expect(fetchApiStatus()).resolves.toBe("unreachable");
  });
});
