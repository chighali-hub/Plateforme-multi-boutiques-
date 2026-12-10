import { http as mswHttp, HttpResponse } from "msw";
import { describe, expect, expectTypeOf, it } from "vitest";

import { server } from "@/test/server";

import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  type ApiPath,
  type ApiRequestBody,
  type ApiResponse,
  buildPath,
  type PathsFor,
} from "./http";
import type { components } from "./schema";

describe("types déduits du schéma", () => {
  it("retire le préfixe /api/v1 et associe réponses et corps", () => {
    expectTypeOf<"/auth/me/">().toExtend<ApiPath>();
    expectTypeOf<"/api/v1/auth/me/">().not.toExtend<ApiPath>();
    expectTypeOf<"/auth/me/">().toExtend<PathsFor<"get">>();
    expectTypeOf<"/auth/me/">().not.toExtend<PathsFor<"post">>();
    expectTypeOf<ApiResponse<"/auth/me/", "get">>().toEqualTypeOf<components["schemas"]["User"]>();
    expectTypeOf<ApiResponse<"/auth/logout/", "post">>().toEqualTypeOf<undefined>();
    expectTypeOf<ApiRequestBody<"/auth/shop/login/", "post">>().toEqualTypeOf<
      components["schemas"]["LoginRequest"]
    >();
  });
});

describe("chemins", () => {
  it("remplace et encode les paramètres", () => {
    expect(buildPath("/shop/orders/{id}/", { id: 12 })).toBe("/shop/orders/12/");
    expect(buildPath("/public/shops/{slug}/", { slug: "a b" })).toBe("/public/shops/a%20b/");
    expect(buildPath("/auth/me/")).toBe("/auth/me/");
  });

  it("refuse un paramètre manquant", () => {
    expect(() => buildPath("/shop/orders/{id}/", {})).toThrow("id");
  });
});

describe("appels typés", () => {
  it("envoie la méthode, le chemin, la requête et le corps", async () => {
    const seen: string[] = [];
    server.use(
      mswHttp.all("*/api/v1/*", async ({ request }) => {
        const url = new URL(request.url);
        const isJson = request.headers.get("Content-Type")?.startsWith("application/json");
        const body = isJson ? await request.text() : "";
        seen.push(`${request.method} ${url.pathname}${url.search} ${body}`.trim());
        return request.method === "DELETE"
          ? new HttpResponse(null, { status: 204 })
          : HttpResponse.json({ ok: true });
      }),
    );

    await apiGet("/shop/orders/", { query: { page: 2 } });
    await apiGet("/shop/orders/{id}/", { path: { id: 7 } });
    await apiPost("/auth/shop/login/", { email: "a@b.mr", password: "secret" });
    await apiPatch("/shop/categories/{id}/", { name_fr: "Thé" }, { path: { id: 3 } });
    await apiPut("/shop/me/id-card/", new FormData());
    const deleted = await apiDelete("/shop/categories/{id}/", { path: { id: 3 } });

    expect(deleted).toBe("");
    expect(seen).toEqual([
      "GET /api/v1/shop/orders/?page=2",
      "GET /api/v1/shop/orders/7/",
      'POST /api/v1/auth/shop/login/ {"email":"a@b.mr","password":"secret"}',
      'PATCH /api/v1/shop/categories/3/ {"name_fr":"Thé"}',
      "PUT /api/v1/shop/me/id-card/",
      "DELETE /api/v1/shop/categories/3/",
    ]);
  });
});
