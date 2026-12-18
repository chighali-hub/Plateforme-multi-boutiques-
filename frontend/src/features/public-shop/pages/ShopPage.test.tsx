import { QueryClient } from "@tanstack/react-query";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import {
  apiErrorBody,
  makePublicCategory,
  makePublicProduct,
  makePublicProductPage,
  makePublicShopDetail,
} from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

const SHOP = "*/api/v1/public/shops/aicha-mode/";
const PRODUCTS = "*/api/v1/public/shops/aicha-mode/products/";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

/** Sans réessais : un état d'erreur apparaît tout de suite. */
function noRetry() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

describe("Page boutique /boutiques/:slug", () => {
  it("en-tête aux couleurs, boutons Appeler et WhatsApp, grille de produits ; sans violation axe", async () => {
    server.use(
      http.get(SHOP, () =>
        HttpResponse.json(
          makePublicShopDetail({
            name: "Aïcha Mode",
            slug: "aicha-mode",
            primary_color: "#7C2D5B",
            accent_color: "#D4A52A",
            address: "Tevragh Zeina, Nouakchott",
          }),
        ),
      ),
      http.get(PRODUCTS, () =>
        HttpResponse.json(
          makePublicProductPage([
            makePublicProduct({ id: 120, name: "Melhfa bleue royale" }),
            makePublicProduct({ id: 133, name: "Voile noir" }),
          ]),
        ),
      ),
    );
    const { container } = await renderRoute("/boutiques/aicha-mode", { session: null });

    expect(await screen.findByRole("heading", { level: 1, name: "Aïcha Mode" })).toBeVisible();
    const card = await screen.findByRole("link", { name: "Melhfa bleue royale" });
    expect(card).toHaveAttribute("href", "/boutiques/aicha-mode/produits/120");
    expect(screen.getByRole("link", { name: "Voile noir" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Appeler le/ })).toHaveAttribute(
      "href",
      "tel:+22236123456",
    );
    expect(screen.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
      "href",
      "https://wa.me/22236123456",
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("boutique introuvable : page « Cette boutique n'est pas disponible »", async () => {
    server.use(http.get(SHOP, () => HttpResponse.json(apiErrorBody("NOT_FOUND"), { status: 404 })));
    await renderRoute("/boutiques/aicha-mode", { session: null });

    expect(
      await screen.findByRole("heading", { name: "Cette boutique n'est pas disponible" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Retour à l'accueil" })).toHaveAttribute("href", "/");
  });

  it("catégories affichées seulement si plusieurs, et le clic filtre la grille", async () => {
    const requests: URL[] = [];
    server.use(
      http.get(SHOP, () =>
        HttpResponse.json(
          makePublicShopDetail({
            slug: "aicha-mode",
            has_multiple_categories: true,
            categories: [
              makePublicCategory({ id: 4, name: "Melhfas", products_count: 250 }),
              makePublicCategory({ id: 5, name: "Voiles", products_count: 30 }),
            ],
          }),
        ),
      ),
      http.get(PRODUCTS, ({ request }) => {
        requests.push(new URL(request.url));
        return HttpResponse.json(
          makePublicProductPage([makePublicProduct({ name: "Un produit" })]),
        );
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode", { session: null });

    expect(await screen.findByRole("link", { name: /Melhfas/ })).toBeVisible();
    expect(screen.getByRole("link", { name: /Voiles/ })).toBeVisible();
    expect(screen.getByRole("link", { name: "Tous" })).toBeVisible();

    await user.click(screen.getByRole("link", { name: /Melhfas/ }));
    await waitFor(() => expect(requests.at(-1)?.searchParams.get("category")).toBe("4"));
    expect(screen.getByRole("link", { name: /Melhfas/ })).toHaveAttribute("aria-current", "true");
  });

  it("une seule catégorie : aucune puce de catégorie", async () => {
    server.use(
      http.get(SHOP, () =>
        HttpResponse.json(
          makePublicShopDetail({
            slug: "aicha-mode",
            has_multiple_categories: false,
            categories: [makePublicCategory({ id: 4, name: "Melhfas" })],
          }),
        ),
      ),
      http.get(PRODUCTS, () =>
        HttpResponse.json(makePublicProductPage([makePublicProduct({ name: "Un produit" })])),
      ),
    );
    await renderRoute("/boutiques/aicha-mode", { session: null });

    await screen.findByRole("link", { name: "Un produit" });
    expect(screen.queryByRole("navigation", { name: "Catégories" })).not.toBeInTheDocument();
  });

  it("filtres combinés : prix min > max renvoie 400, message sous le champ", async () => {
    server.use(
      http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
      http.get(PRODUCTS, ({ request }) => {
        const url = new URL(request.url);
        const min = Number(url.searchParams.get("min_price"));
        const max = Number(url.searchParams.get("max_price"));
        if (min && max && min > max) {
          return HttpResponse.json(apiErrorBody("VALIDATION_ERROR", { min_price: ["Invalide"] }), {
            status: 400,
          });
        }
        return HttpResponse.json(
          makePublicProductPage([makePublicProduct({ name: "Un produit" })]),
        );
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode", { session: null });

    await screen.findByRole("link", { name: "Un produit" });
    await user.type(screen.getByLabelText("Prix min"), "5000");
    await user.type(screen.getByLabelText("Prix max"), "1000");
    await user.click(screen.getByRole("button", { name: "Appliquer" }));

    expect(
      await screen.findByText("Le prix minimum doit être inférieur ou égal au prix maximum."),
    ).toBeVisible();
  });

  it("filtre invalide dès l'ouverture (400 sans données) : état « Filtre non valide »", async () => {
    server.use(
      http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
      http.get(PRODUCTS, () =>
        HttpResponse.json(apiErrorBody("VALIDATION_ERROR"), { status: 400 }),
      ),
    );
    await renderRoute("/boutiques/aicha-mode?min_price=5000&max_price=1000", { session: null });

    expect(await screen.findByText("Filtre non valide")).toBeVisible();
  });

  it("recherche et tri écrits dans l'URL et envoyés à l'API", async () => {
    const requests: URL[] = [];
    server.use(
      http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
      http.get(PRODUCTS, ({ request }) => {
        requests.push(new URL(request.url));
        return HttpResponse.json(
          makePublicProductPage([makePublicProduct({ name: "Un produit" })]),
        );
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode", { session: null });

    await screen.findByRole("link", { name: "Un produit" });
    await user.type(screen.getByLabelText("Rechercher dans la boutique"), "melhfa");
    await user.click(screen.getByRole("button", { name: "Appliquer" }));
    await waitFor(() => expect(requests.at(-1)?.searchParams.get("search")).toBe("melhfa"));

    const sort = screen.getByRole("combobox", { name: "Trier" });
    await user.click(sort);
    await user.click(await screen.findByRole("option", { name: "Prix croissant" }));
    await waitFor(() => expect(requests.at(-1)?.searchParams.get("ordering")).toBe("price"));
  });

  it("aucun produit sans filtre : état vide propre à la boutique", async () => {
    server.use(
      http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
      http.get(PRODUCTS, () => HttpResponse.json(makePublicProductPage([]))),
    );
    await renderRoute("/boutiques/aicha-mode", { session: null });

    expect(await screen.findByText("Aucun produit pour le moment")).toBeVisible();
  });

  it("aucun produit avec filtre : état vide et « Réinitialiser les filtres »", async () => {
    server.use(
      http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
      http.get(PRODUCTS, ({ request }) => {
        const search = new URL(request.url).searchParams.get("search");
        return HttpResponse.json(
          makePublicProductPage(search ? [] : [makePublicProduct({ name: "Un produit" })]),
        );
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode?search=zzz", { session: null });

    expect(await screen.findByText("Aucun produit ne correspond")).toBeVisible();
    await user.click(screen.getAllByRole("button", { name: "Réinitialiser les filtres" })[0]!);
    expect(await screen.findByRole("link", { name: "Un produit" })).toBeVisible();
  });

  it("« Voir plus » charge la page suivante", async () => {
    server.use(
      http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
      http.get(PRODUCTS, ({ request }) => {
        const page = new URL(request.url).searchParams.get("page");
        if (page === "2") {
          return HttpResponse.json(
            makePublicProductPage([makePublicProduct({ name: "Produit 2" })]),
          );
        }
        return HttpResponse.json(
          makePublicProductPage([makePublicProduct({ name: "Produit 1" })], {
            count: 25,
            next: "http://localhost/api/v1/public/shops/aicha-mode/products/?page=2",
          }),
        );
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode", { session: null });

    await screen.findByRole("link", { name: "Produit 1" });
    await user.click(screen.getByRole("button", { name: "Voir plus" }));
    expect(await screen.findByRole("link", { name: "Produit 2" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Voir plus" })).not.toBeInTheDocument();
  });

  it("erreur serveur sur les produits : « Réessayer » recharge", async () => {
    server.use(
      http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))),
      http.get(PRODUCTS, () => HttpResponse.json(apiErrorBody("SERVER_ERROR"), { status: 500 })),
    );
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode", { session: null, queryClient: noRetry() });

    const retry = await screen.findByRole("button", { name: "Réessayer" });
    server.use(
      http.get(PRODUCTS, () =>
        HttpResponse.json(makePublicProductPage([makePublicProduct({ name: "Rétabli" })])),
      ),
    );
    await user.click(retry);
    expect(await screen.findByRole("link", { name: "Rétabli" })).toBeVisible();
  });

  it("mise en page magazine : premier produit mis en avant", async () => {
    server.use(
      http.get(SHOP, () =>
        HttpResponse.json(
          makePublicShopDetail({
            slug: "aicha-mode",
            theme: { code: "magazine", layout: "MAGAZINE" },
          }),
        ),
      ),
      http.get(PRODUCTS, () =>
        HttpResponse.json(
          makePublicProductPage([
            makePublicProduct({ id: 1, name: "Vedette" }),
            makePublicProduct({ id: 2, name: "Ordinaire" }),
          ]),
        ),
      ),
    );
    await renderRoute("/boutiques/aicha-mode", { session: null });

    expect(await screen.findByText("À la une")).toBeVisible();
    expect(screen.getByRole("link", { name: /Vedette/ })).toHaveAttribute(
      "href",
      "/boutiques/aicha-mode/produits/1",
    );
  });

  it("filtres conservés au retour arrière", async () => {
    const requests: URL[] = [];
    server.use(
      http.get(SHOP, () =>
        HttpResponse.json(
          makePublicShopDetail({
            slug: "aicha-mode",
            has_multiple_categories: true,
            categories: [
              makePublicCategory({ id: 4, name: "Melhfas" }),
              makePublicCategory({ id: 5, name: "Voiles" }),
            ],
          }),
        ),
      ),
      http.get(PRODUCTS, ({ request }) => {
        requests.push(new URL(request.url));
        return HttpResponse.json(
          makePublicProductPage([makePublicProduct({ name: "Un produit" })]),
        );
      }),
    );
    const user = userEvent.setup();
    const { router } = await renderRoute("/boutiques/aicha-mode", { session: null });

    await user.click(await screen.findByRole("link", { name: /Melhfas/ }));
    await waitFor(() => expect(requests.at(-1)?.searchParams.get("category")).toBe("4"));
    await user.click(screen.getByRole("link", { name: /Voiles/ }));
    await waitFor(() => expect(requests.at(-1)?.searchParams.get("category")).toBe("5"));

    await act(async () => {
      await router.navigate(-1);
    });
    await waitFor(() =>
      expect(screen.getByRole("link", { name: /Melhfas/ })).toHaveAttribute("aria-current", "true"),
    );
    expect(requests.at(-1)?.searchParams.get("category")).toBe("4");
  });

  it("changement de langue : le contenu est rechargé en arabe (RTL)", async () => {
    server.use(
      http.get(SHOP, ({ request }) => {
        const lang = new URL(request.url).searchParams.get("lang");
        return HttpResponse.json(
          makePublicShopDetail({
            slug: "aicha-mode",
            name: lang === "ar" ? "عائشة مود" : "Aïcha Mode",
          }),
        );
      }),
      http.get(PRODUCTS, ({ request }) => {
        const lang = new URL(request.url).searchParams.get("lang");
        return HttpResponse.json(
          makePublicProductPage([
            makePublicProduct({ name: lang === "ar" ? "ملحفة زرقاء" : "Melhfa bleue" }),
          ]),
        );
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode", { session: null });

    expect(await screen.findByRole("heading", { level: 1, name: "Aïcha Mode" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "العربية" }));
    expect(await screen.findByRole("heading", { level: 1, name: "عائشة مود" })).toBeVisible();
    expect(await screen.findByRole("link", { name: "ملحفة زرقاء" })).toBeVisible();
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
  });

  it("titre de l'onglet : nom de la boutique, titre générique pendant le chargement", async () => {
    server.use(
      http.get(SHOP, () =>
        HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode", name: "Aïcha Mode" })),
      ),
    );
    await renderRoute("/boutiques/aicha-mode", { session: null });
    await screen.findByRole("heading", { level: 1, name: "Aïcha Mode" });
    await waitFor(() => expect(document.title).toBe("Aïcha Mode · Plateforme multi-boutiques"));
  });

  it("prix : bornes de la boutique indiquées dans les champs vides, sans filtrer", async () => {
    let params: URLSearchParams | undefined;
    server.use(
      http.get(SHOP, () =>
        HttpResponse.json(
          makePublicShopDetail({ slug: "aicha-mode", price_range: { min: 500, max: 45000 } }),
        ),
      ),
      http.get(PRODUCTS, ({ request }) => {
        params = new URL(request.url).searchParams;
        return HttpResponse.json(makePublicProductPage([makePublicProduct()]));
      }),
    );
    await renderRoute("/boutiques/aicha-mode", { session: null });
    const min = await screen.findByRole("textbox", { name: "Prix min" });
    expect(min).toHaveValue("");
    expect(min).toHaveAttribute("placeholder", "500");
    expect(screen.getByRole("textbox", { name: "Prix max" })).toHaveAttribute(
      "placeholder",
      "45\u202F000",
    );
    await waitFor(() => expect(params).toBeDefined());
    expect(params?.has("min_price")).toBe(false);
    expect(params?.has("max_price")).toBe(false);
  });

  it("recherche d'un seul caractère : message sous le champ au lieu de tout afficher", async () => {
    let search: string | null | undefined;
    server.use(
      http.get(PRODUCTS, ({ request }) => {
        search = new URL(request.url).searchParams.get("search");
        return HttpResponse.json(makePublicProductPage([makePublicProduct()]));
      }),
    );
    await renderRoute("/boutiques/aicha-mode?search=z", { session: null });
    const field = await screen.findByRole("searchbox", { name: "Rechercher dans la boutique" });
    expect(field).toHaveAccessibleDescription(
      "Saisissez au moins 2 caractères pour lancer la recherche.",
    );
    expect(field).toHaveAttribute("aria-invalid", "true");
    await waitFor(() => expect(search).toBeNull());
  });
});
