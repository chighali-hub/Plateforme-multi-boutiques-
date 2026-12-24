import { QueryClient } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { cart } from "@/features/cart";
import { tracking } from "@/features/order-tracking";
import { axe } from "@/test/axe";
import { apiErrorBody, makeOrderCreated, makePublicShopDetail } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

const SHOP = "*/api/v1/public/shops/aicha-mode/";
const ORDER = "*/api/v1/public/shops/aicha-mode/orders/";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

function noRetry() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function withShop() {
  server.use(http.get(SHOP, () => HttpResponse.json(makePublicShopDetail({ slug: "aicha-mode" }))));
}

/** Remplit la capture, le nom et le téléphone (le montant est pré-rempli avec l'acompte). */
async function fillPayment(user: ReturnType<typeof userEvent.setup>) {
  const file = new File(["preuve"], "capture.png", { type: "image/png" });
  // Attend que le formulaire soit rendu (le devis chargé), puis joint la capture.
  const input = await screen.findByLabelText(/Capture du paiement/);
  await user.upload(input, file);
  await user.type(screen.getByLabelText(/Votre nom/), "Awa Sy");
  await user.type(screen.getByLabelText(/Votre téléphone/), "36123456");
}

describe("page de paiement", () => {
  it("panier vide : invite à retourner à la boutique", async () => {
    withShop();
    await renderRoute("/boutiques/aicha-mode/paiement", { session: null });
    await screen.findByRole("heading", { level: 1, name: "Votre panier est vide" });
    expect(screen.getByRole("link", { name: "Retour à la boutique" })).toHaveAttribute(
      "href",
      "/boutiques/aicha-mode",
    );
  });

  it("paiement complet : soumet, confirme, vide le panier et suit la commande ; sans violation axe", async () => {
    withShop();
    cart.add("aicha-mode", 101, 2);
    const user = userEvent.setup();
    const { container } = await renderRoute("/boutiques/aicha-mode/paiement", {
      session: null,
      queryClient: noRetry(),
    });

    await screen.findByRole("heading", { level: 1, name: "Finaliser le paiement" });
    expect(await screen.findByText("Acompte à payer maintenant")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Votre commande" })).toBeVisible();
    expect(await axe(container)).toHaveNoViolations();

    await fillPayment(user);
    await user.click(screen.getByRole("button", { name: "Soumettre le paiement" }));

    await screen.findByRole("heading", { level: 1, name: "Merci pour votre commande !" });
    // Le paiement n'est pas encore vérifié par la boutique (03 §2.7).
    expect(
      screen.getByText(
        "Votre paiement a été envoyé avec succès. La boutique va le vérifier et vous contacter.",
      ),
    ).toBeVisible();
    expect(screen.getByText("CMD-2026-000042")).toBeVisible();
    expect(cart.linesOf("aicha-mode")).toHaveLength(0);
    expect(tracking.list().map((order) => order.reference)).toContain("CMD-2026-000042");
    // Parcours complet en plusieurs étapes : sous la charge de la suite entière avec couverture, le
    // budget de 5 s par défaut d'un test est juste. On lui laisse de la marge.
  }, 15_000);

  it("champs obligatoires manquants : erreurs sous les champs, aucune commande", async () => {
    withShop();
    cart.add("aicha-mode", 101, 1);
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode/paiement", { session: null, queryClient: noRetry() });

    await screen.findByRole("button", { name: "Soumettre le paiement" });
    await user.click(screen.getByRole("button", { name: "Soumettre le paiement" }));

    expect(await screen.findByText("Ajoutez la capture de votre paiement.")).toBeVisible();
    expect(screen.getByText("Indiquez votre nom.")).toBeVisible();
    expect(screen.getByText("Indiquez un numéro mauritanien valide.")).toBeVisible();
  });

  it("panier modifié par le serveur (409) : retire le produit indisponible", async () => {
    withShop();
    server.use(
      http.post(ORDER, () =>
        HttpResponse.json(apiErrorBody("CART_CHANGED", { unavailable_product_ids: [101] }), {
          status: 409,
        }),
      ),
    );
    cart.add("aicha-mode", 101, 1);
    cart.add("aicha-mode", 102, 1);
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode/paiement", { session: null, queryClient: noRetry() });

    await screen.findByRole("heading", { level: 1, name: "Finaliser le paiement" });
    await fillPayment(user);
    await user.click(screen.getByRole("button", { name: "Soumettre le paiement" }));

    await waitFor(() =>
      expect(cart.linesOf("aicha-mode").map((line) => line.product_id)).toEqual([102]),
    );
  });
});

describe("page de paiement : corrections de la revue de la phase 7", () => {
  it("adresse de plus de 255 caractères : message sous le champ, aucune commande", async () => {
    withShop();
    let sent = false;
    server.use(
      http.post(ORDER, () => {
        sent = true;
        return HttpResponse.json(makeOrderCreated(), { status: 201 });
      }),
    );
    cart.add("aicha-mode", 101, 1);
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode/paiement", { session: null, queryClient: noRetry() });

    await screen.findByRole("heading", { level: 1, name: "Finaliser le paiement" });
    await fillPayment(user);
    const address = screen.getByLabelText(/Adresse de livraison/);
    expect(address).toHaveAttribute("maxlength", "255");
    // Contourne la limite du navigateur (collage d'un texte trop long par un script).
    address.removeAttribute("maxlength");
    await user.type(address, "a".repeat(260));
    await user.click(screen.getByRole("button", { name: "Soumettre le paiement" }));

    expect(await screen.findByText("L'adresse ne doit pas dépasser 255 caractères.")).toBeVisible();
    expect(sent).toBe(false);
  }, 15_000);

  it("erreur du serveur sur l'adresse (400) : affichée sous le champ", async () => {
    withShop();
    server.use(
      http.post(ORDER, () =>
        HttpResponse.json(
          apiErrorBody("VALIDATION_ERROR", {
            delivery_address: ["Adresse refusée par le serveur."],
          }),
          { status: 400 },
        ),
      ),
    );
    cart.add("aicha-mode", 101, 1);
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode/paiement", { session: null, queryClient: noRetry() });

    await screen.findByRole("heading", { level: 1, name: "Finaliser le paiement" });
    await fillPayment(user);
    await user.click(screen.getByRole("button", { name: "Soumettre le paiement" }));
    expect(await screen.findByText("Adresse refusée par le serveur.")).toBeVisible();
  });

  it("montant inférieur à l'acompte : avertissement conforme à 03 §2.6", async () => {
    withShop();
    cart.add("aicha-mode", 101, 2);
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode/paiement", { session: null, queryClient: noRetry() });

    const amount = await screen.findByLabelText(/Montant payé/);
    await user.clear(amount);
    await user.type(amount, "100");
    expect(
      screen.getByText(
        "Ce montant est inférieur à l'acompte demandé : la boutique pourra vous demander de compléter l'acompte.",
      ),
    ).toBeVisible();
  });

  it("panier modifié (409) : le montant suit le nouvel acompte", async () => {
    withShop();
    server.use(
      http.post(ORDER, () =>
        HttpResponse.json(apiErrorBody("CART_CHANGED", { unavailable_product_ids: [101] }), {
          status: 409,
        }),
      ),
    );
    cart.add("aicha-mode", 101, 1);
    cart.add("aicha-mode", 102, 1);
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode/paiement", { session: null, queryClient: noRetry() });

    const amount = await screen.findByLabelText(/Montant payé/);
    // Devis de test : acompte de 40 %, 2 produits à 2 500 MRU, puis 1 seul.
    expect(amount).toHaveValue("2000");
    await fillPayment(user);
    await user.click(screen.getByRole("button", { name: "Soumettre le paiement" }));

    await waitFor(() => expect(screen.getByLabelText(/Montant payé/)).toHaveValue("1000"));
  }, 15_000);

  it("trop de tentatives (429) : délai indiqué en minutes", async () => {
    withShop();
    server.use(
      http.post(ORDER, () =>
        HttpResponse.json(apiErrorBody("THROTTLED", { retry_after: 600 }), { status: 429 }),
      ),
    );
    cart.add("aicha-mode", 101, 1);
    const user = userEvent.setup();
    await renderRoute("/boutiques/aicha-mode/paiement", { session: null, queryClient: noRetry() });

    await screen.findByRole("heading", { level: 1, name: "Finaliser le paiement" });
    await fillPayment(user);
    await user.click(screen.getByRole("button", { name: "Soumettre le paiement" }));
    expect(await screen.findByText("Trop de tentatives. Réessayez dans 10 min.")).toBeVisible();
  });
});

describe("page de confirmation", () => {
  it("ouverte directement : affiche la référence de l'URL et le lien de suivi", async () => {
    server.use(http.post(ORDER, () => HttpResponse.json(makeOrderCreated(), { status: 201 })));
    await renderRoute("/commande/CMD-2026-000099", { session: null });

    await screen.findByRole("heading", { level: 1, name: "Merci pour votre commande !" });
    expect(screen.getByText("CMD-2026-000099")).toBeVisible();
    expect(screen.getByRole("link", { name: "Suivre mes commandes" })).toHaveAttribute(
      "href",
      "/mes-commandes",
    );
  });
});
