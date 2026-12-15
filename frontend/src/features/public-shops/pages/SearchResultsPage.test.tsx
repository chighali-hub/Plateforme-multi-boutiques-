import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { makePublicShopCard, makePublicShopPage } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

const SHOPS = "*/api/v1/public/shops/";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

describe("Résultats /recherche", () => {
  it("rappelle la recherche, cherche dans la langue active, affiche les cartes", async () => {
    let params: URLSearchParams | undefined;
    server.use(
      http.get(SHOPS, ({ request }) => {
        params = new URL(request.url).searchParams;
        return HttpResponse.json(
          makePublicShopPage([makePublicShopCard({ name: "Melhfa House", slug: "melhfa-house" })]),
        );
      }),
    );
    const { container } = await renderRoute("/recherche?q=melehfa", { session: null, lang: "ar" });

    expect(await screen.findByRole("heading", { level: 1, name: /melehfa/ })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Melhfa House/ })).toBeInTheDocument();
    expect(params?.get("search")).toBe("melehfa");
    // Recherche dans la langue active (03 §2.2).
    expect(params?.get("lang")).toBe("ar");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("aucun résultat : état vide avec conseils", async () => {
    server.use(http.get(SHOPS, () => HttpResponse.json(makePublicShopPage([]))));
    await renderRoute("/recherche?q=xyztrouvepas", { session: null });
    expect(await screen.findByText("Aucun résultat pour « xyztrouvepas »")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Effacer la recherche" })).toHaveAttribute(
      "href",
      "/recherche",
    );
    expect(screen.getByText(/Vérifiez l'orthographe ou essayez un autre mot/)).toBeInTheDocument();
  });

  it("plus de 100 caractères dans l'adresse : recherche limitée à ce que l'API accepte", async () => {
    let search: string | null = null;
    server.use(
      http.get(SHOPS, ({ request }) => {
        search = new URL(request.url).searchParams.get("search");
        return HttpResponse.json(makePublicShopPage([]));
      }),
    );
    await renderRoute(`/recherche?q=${"a".repeat(150)}`, { session: null });
    await waitFor(() => expect(search).toBe("a".repeat(100)));
  });

  it.each([
    ["sans q", "/recherche"],
    ["avec un seul caractère", "/recherche?q=z"],
  ])("%s : invite à saisir une recherche, sans appeler la liste", async (_case, path) => {
    let called = false;
    server.use(
      http.get(SHOPS, () => {
        called = true;
        return HttpResponse.json(makePublicShopPage([]));
      }),
    );
    await renderRoute(path, { session: null });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Que cherchez-vous ?" }),
    ).toBeInTheDocument();
    expect(called).toBe(false);
  });
});
