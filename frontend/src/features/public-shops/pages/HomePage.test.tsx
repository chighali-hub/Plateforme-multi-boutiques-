import { QueryClient } from "@tanstack/react-query";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { apiErrorBody, makePublicShopCard, makePublicShopPage } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

const SHOPS = "*/api/v1/public/shops/";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

describe("Accueil /", () => {
  it("affiche la grille de boutiques aux couleurs de chacune (FR), sans violation axe", async () => {
    server.use(
      http.get(SHOPS, () =>
        HttpResponse.json(
          makePublicShopPage([
            makePublicShopCard({
              name: "Aïcha Mode",
              slug: "aicha-mode",
              primary_color: "#7C2D5B",
            }),
            makePublicShopCard({ name: "Khadija Store", slug: "khadija-store" }),
          ]),
        ),
      ),
    );
    const { container } = await renderRoute("/", { session: null });

    const card = await screen.findByRole("link", { name: /Aïcha Mode/ });
    expect(card).toHaveAttribute("href", "/boutiques/aicha-mode");
    // Couleurs propres à la boutique posées sur la carte (texte calculé pour rester lisible, §2.5).
    expect(card).toHaveAttribute("data-shop-colors");
    expect(screen.getByRole("link", { name: /Khadija Store/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Toutes les boutiques de Mauritanie, au même endroit",
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("premier chargement : zone aria-busy, puis les cartes", async () => {
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    server.use(
      http.get(SHOPS, async () => {
        await answered;
        return HttpResponse.json(makePublicShopPage([makePublicShopCard({ name: "Tardive" })]));
      }),
    );
    const { container } = await renderRoute("/", { session: null });

    await waitFor(() => expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument());
    answer();
    expect(await screen.findByRole("link", { name: /Tardive/ })).toBeInTheDocument();
    expect(container.querySelector("[aria-busy='true']")).toBeNull();
  });

  it("aucune boutique : état vide « Les premières boutiques arrivent »", async () => {
    server.use(http.get(SHOPS, () => HttpResponse.json(makePublicShopPage([]))));
    await renderRoute("/", { session: null });
    const title = await screen.findByText("Les premières boutiques arrivent");
    const state = title.closest("section") as HTMLElement;
    expect(within(state).getByRole("link", { name: "Créer votre boutique" })).toHaveAttribute(
      "href",
      "/creer-ma-boutique",
    );
  });

  it("erreur serveur : état d'erreur, « Réessayer » recharge", async () => {
    server.use(
      http.get(SHOPS, () => HttpResponse.json(apiErrorBody("SERVER_ERROR"), { status: 500 })),
    );
    const user = userEvent.setup();
    // Sans réessais automatiques : l'état d'erreur apparaît tout de suite (pas de backoff 5xx).
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await renderRoute("/", { session: null, queryClient });

    const retry = await screen.findByRole("button", { name: "Réessayer" });
    server.use(
      http.get(SHOPS, () =>
        HttpResponse.json(makePublicShopPage([makePublicShopCard({ name: "Rétablie" })])),
      ),
    );
    await user.click(retry);
    expect(await screen.findByRole("link", { name: /Rétablie/ })).toBeInTheDocument();
  });

  it("« Voir plus » charge la page suivante", async () => {
    server.use(
      http.get(SHOPS, ({ request }) => {
        const page = new URL(request.url).searchParams.get("page");
        if (page === "2") {
          return HttpResponse.json(
            makePublicShopPage([makePublicShopCard({ name: "Deuxième page", slug: "page-2" })], {
              count: 25,
            }),
          );
        }
        return HttpResponse.json(
          makePublicShopPage([makePublicShopCard({ name: "Première page", slug: "page-1" })], {
            count: 25,
            next: "http://localhost/api/v1/public/shops/?page=2",
          }),
        );
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/", { session: null });

    await screen.findByRole("link", { name: /Première page/ });
    const more = screen.getByRole("button", { name: "Voir plus" });
    await user.click(more);
    expect(await screen.findByRole("link", { name: /Deuxième page/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Voir plus" })).not.toBeInTheDocument();
  });

  it("« Voir plus » en échec : les boutiques restent affichées, « Réessayer » charge la suite", async () => {
    let failing = true;
    server.use(
      http.get(SHOPS, ({ request }) => {
        if (new URL(request.url).searchParams.get("page") !== "2") {
          return HttpResponse.json(
            makePublicShopPage([makePublicShopCard({ name: "Première page", slug: "page-1" })], {
              count: 25,
              next: "http://localhost/api/v1/public/shops/?page=2",
            }),
          );
        }
        return failing
          ? HttpResponse.json(apiErrorBody("SERVER_ERROR"), { status: 500 })
          : HttpResponse.json(
              makePublicShopPage([makePublicShopCard({ name: "Deuxième page", slug: "page-2" })]),
            );
      }),
    );
    const user = userEvent.setup();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await renderRoute("/", { session: null, queryClient });

    await user.click(await screen.findByRole("button", { name: "Voir plus" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("La suite n'a pas pu être chargée");
    expect(screen.getByRole("link", { name: /Première page/ })).toBeInTheDocument();

    failing = false;
    await user.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(await screen.findByRole("link", { name: /Deuxième page/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Première page/ })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("préchargement au survol : une réponse par langue", async () => {
    const languages: (string | null)[] = [];
    server.use(
      http.get("*/api/v1/public/shops/aicha/", ({ request }) => {
        languages.push(new URL(request.url).searchParams.get("lang"));
        return HttpResponse.json({});
      }),
      http.get(SHOPS, () =>
        HttpResponse.json(
          makePublicShopPage([makePublicShopCard({ name: "Aïcha", slug: "aicha" })]),
        ),
      ),
    );
    const user = userEvent.setup();
    await renderRoute("/", { session: null });
    await user.hover(await screen.findByRole("link", { name: /Aïcha/ }));
    await waitFor(() => expect(languages).toEqual(["fr"]));

    await user.click(screen.getByRole("button", { name: "العربية" }));
    await screen.findByRole("heading", { level: 1, name: "كل متاجر موريتانيا في مكان واحد" });
    await user.hover(await screen.findByRole("link", { name: /Aïcha/ }));
    await waitFor(() => expect(languages).toEqual(["fr", "ar"]));
  });

  it("en arabe : titre arabe et page de droite à gauche", async () => {
    await renderRoute("/", { session: null, lang: "ar" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "كل متاجر موريتانيا في مكان واحد" }),
    ).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
  });
});

describe("Accueil / — encart commerçant", () => {
  it("mène à la création de boutique", async () => {
    await renderRoute("/", { session: null });
    const banner = await screen.findByRole("heading", { name: "Vous êtes commerçant ?" });
    const section = banner.closest("section") as HTMLElement;
    expect(within(section).getByRole("link", { name: "Créer votre boutique" })).toHaveAttribute(
      "href",
      "/creer-ma-boutique",
    );
  });
});
