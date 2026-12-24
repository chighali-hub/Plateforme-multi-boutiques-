import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { apiErrorBody, makeShopUser, makeTokens } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

import { PENDING_VERIFICATION_KEY } from "../lib/pendingVerification";

const LOGIN = "*/api/v1/auth/shop/login/";
const RESEND = "*/api/v1/auth/otp/resend/";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(/Adresse e-mail/), email);
  await user.type(screen.getByLabelText(/^Mot de passe/), password);
  await user.click(screen.getByRole("button", { name: "Se connecter" }));
}

describe("Connexion /connexion", () => {
  it("formulaire accessible, lien « Mot de passe oublié » et lien d'inscription ; sans violation axe", async () => {
    const { container } = await renderRoute("/connexion", { session: null });
    await screen.findByRole("heading", { level: 1, name: "Connexion à votre boutique" });
    expect(screen.getByRole("link", { name: "Mot de passe oublié ?" })).toHaveAttribute(
      "href",
      "/mot-de-passe-oublie",
    );
    expect(screen.getByRole("link", { name: "Créer votre boutique" })).toHaveAttribute(
      "href",
      "/creer-ma-boutique",
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("champs vides : erreurs sous les champs, aucun appel", async () => {
    let called = false;
    server.use(
      http.post(LOGIN, () => {
        called = true;
        return HttpResponse.json({});
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/connexion", { session: null });
    await user.click(await screen.findByRole("button", { name: "Se connecter" }));
    expect(screen.getByText("Indiquez votre adresse e-mail.")).toBeVisible();
    expect(screen.getByText("Indiquez votre mot de passe.")).toBeVisible();
    expect(called).toBe(false);
  });

  it("connexion réussie : la boutique arrive sur l'écran de son état (en attente : tableau de bord)", async () => {
    let body: unknown;
    const user = makeShopUser({ state: "PENDING", onboarding_step: "COMPLETED" });
    server.use(
      http.post(LOGIN, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeTokens(user));
      }),
      http.get("*/api/v1/auth/me/", () => HttpResponse.json(user)),
    );
    const { router } = await renderRoute("/connexion", { session: null });
    await fillAndSubmit("Aicha@Example.com ", "MotDePasse!2026");

    await waitFor(() => expect(router.state.location.pathname).toBe("/espace-boutique"));
    expect(body).toEqual({ email: "aicha@example.com", password: "MotDePasse!2026" });
  });

  it("connexion d'une boutique en cours d'inscription : écran de bienvenue", async () => {
    const user = makeShopUser({ state: "ONBOARDING", onboarding_step: "CHOOSE_DESIGN" });
    server.use(http.post(LOGIN, () => HttpResponse.json(makeTokens(user))));
    const { router } = await renderRoute("/connexion", { session: null });
    await fillAndSubmit("aicha@example.com", "MotDePasse!2026");
    await waitFor(() => expect(router.state.location.pathname).toBe("/espace-boutique/bienvenue"));
  });

  it("retour vers la page demandée (`next`) après la connexion", async () => {
    server.use(http.post(LOGIN, () => HttpResponse.json(makeTokens(makeShopUser()))));
    const { router } = await renderRoute("/connexion?next=%2Fespace-boutique%2Fcommandes", {
      session: null,
    });
    await fillAndSubmit("aicha@example.com", "MotDePasse!2026");
    await waitFor(() => expect(router.state.location.pathname).toBe("/espace-boutique/commandes"));
  });

  it("identifiants incorrects : message en haut du formulaire", async () => {
    server.use(
      http.post(LOGIN, () =>
        HttpResponse.json(apiErrorBody("INVALID_CREDENTIALS"), { status: 401 }),
      ),
    );
    await renderRoute("/connexion", { session: null });
    await fillAndSubmit("aicha@example.com", "Mauvais!2026");
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou mot de passe incorrect.");
  });

  it("trop de tentatives : délai en secondes", async () => {
    server.use(
      http.post(LOGIN, () =>
        HttpResponse.json(apiErrorBody("THROTTLED", { retry_after: 42 }), { status: 429 }),
      ),
    );
    await renderRoute("/connexion", { session: null });
    await fillAndSubmit("aicha@example.com", "MotDePasse!2026");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Trop de tentatives. Réessayez dans 42 s.",
    );
  });

  it("e-mail non vérifié : un nouveau code part et la page du code s'ouvre", async () => {
    let resent: unknown;
    server.use(
      http.post(LOGIN, () =>
        HttpResponse.json(apiErrorBody("EMAIL_NOT_VERIFIED"), { status: 403 }),
      ),
      http.post(RESEND, async ({ request }) => {
        resent = await request.json();
        return HttpResponse.json({ resend_available_in: 60 });
      }),
    );
    const { router } = await renderRoute("/connexion", { session: null });
    await fillAndSubmit("aicha@example.com", "MotDePasse!2026");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/creer-ma-boutique/verification"),
    );
    expect(resent).toEqual({ email: "aicha@example.com", purpose: "REGISTRATION" });
    expect(await screen.findByText(/un nouveau code vient de vous être envoyé/)).toBeVisible();
    expect(window.sessionStorage.getItem(PENDING_VERIFICATION_KEY)).toContain("aicha@example.com");
  });

  it("boutique expirée : la page « compte expiré » s'ouvre (session)", async () => {
    server.use(
      http.post(LOGIN, () =>
        HttpResponse.json(
          apiErrorBody("SHOP_EXPIRED", {
            expired_at: "2026-12-20T10:00:00+00:00",
            admin_whatsapp: "22334455",
            whatsapp_url: "https://wa.me/22222334455",
          }),
          { status: 403 },
        ),
      ),
    );
    const { router } = await renderRoute("/connexion", { session: null });
    await fillAndSubmit("aicha@example.com", "MotDePasse!2026");
    await waitFor(() => expect(router.state.location.pathname).toBe("/compte-expire"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("après « mot de passe oublié » : bandeau de confirmation", async () => {
    const { router } = await renderRoute("/", { session: null });
    await router.navigate("/connexion", { state: { passwordReset: true } });
    expect(await screen.findByText("Mot de passe modifié")).toBeVisible();
    expect(screen.getByText("Connectez-vous avec votre nouveau mot de passe.")).toBeVisible();
  });

  it("en arabe : page de droite à gauche", async () => {
    await renderRoute("/connexion", { session: null, lang: "ar" });
    expect(
      await screen.findByRole("heading", { level: 1, name: "تسجيل الدخول إلى متجرك" }),
    ).toBeVisible();
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
  });
});
