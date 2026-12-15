import { describe, expect, it } from "vitest";

import { ApiError } from "./errors";
import { createQueryClient, MAX_QUERY_RETRIES, shouldRetryQuery } from "./queryClient";
import { qk } from "./queryKeys";

const error = (status: number, code: ConstructorParameters<typeof ApiError>[0]["code"]) =>
  new ApiError({ status, code });

describe("nouvelles tentatives des requêtes", () => {
  it("n'en fait aucune sur une erreur 4xx", () => {
    expect(shouldRetryQuery(0, error(400, "VALIDATION_ERROR"))).toBe(false);
    expect(shouldRetryQuery(0, error(404, "NOT_FOUND"))).toBe(false);
    expect(shouldRetryQuery(0, error(429, "THROTTLED"))).toBe(false);
  });

  it("en fait au plus deux sur le réseau et les 5xx", () => {
    expect(MAX_QUERY_RETRIES).toBe(2);
    expect(shouldRetryQuery(0, error(0, "NETWORK_ERROR"))).toBe(true);
    expect(shouldRetryQuery(1, error(500, "SERVER_ERROR"))).toBe(true);
    expect(shouldRetryQuery(2, error(503, "SERVER_ERROR"))).toBe(false);
  });

  it("n'en fait aucune sur une requête annulée", () => {
    expect(shouldRetryQuery(0, error(0, "REQUEST_CANCELED"))).toBe(false);
  });

  it("n'en fait aucune sur les écritures", () => {
    const client = createQueryClient();
    expect(client.getDefaultOptions().mutations?.retry).toBe(false);
    expect(client.getDefaultOptions().queries?.retry).toBe(shouldRetryQuery);
  });
});

describe("clés de requêtes", () => {
  it("suivent les fabriques de 07 §3", () => {
    expect(qk.publicShops({ page: 1 })).toEqual(["public", "shops", { page: 1 }]);
    expect(qk.publicShop("thé", "ar")).toEqual(["public", "shop", "thé", { lang: "ar" }]);
    expect(qk.shopMe()).toEqual(["shop", "me"]);
    expect(qk.shopProducts({})).toEqual(["shop", "products", {}]);
    expect(qk.shopOrders({ status: "SUBMITTED" })).toEqual([
      "shop",
      "orders",
      { status: "SUBMITTED" },
    ]);
    expect(qk.shopDashboard()).toEqual(["shop", "dashboard", "current"]);
    expect(qk.shopDashboard("2026-11")).toEqual(["shop", "dashboard", "2026-11"]);
    expect(qk.notificationsCount()).toEqual(["notifications", "unread-count"]);
    expect(qk.adminShops({})).toEqual(["admin", "shops", {}]);
  });
});
