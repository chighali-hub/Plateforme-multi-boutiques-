import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { getSessionState } from "@/shared/auth";
import { axe } from "@/test/axe";
import { apiErrorBody, makeShopUser, makeTokens } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

import {
  PENDING_VERIFICATION_KEY,
  type PendingVerification,
  readPendingVerification,
} from "../lib/pendingVerification";

const VERIFY = "*/api/v1/auth/shop/verify-email/";
const RESEND = "*/api/v1/auth/otp/resend/";
const PAGE = "/creer-ma-boutique/verification";
const EMAIL = "aicha@example.com";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

/** Code en attente : `resendIn` secondes avant de pouvoir renvoyer (négatif : déjà possible). */
function storePending(resendIn = 60, expiresIn = 600) {
  const now = Date.now();
  const pending: PendingVerification = {
    email: EMAIL,
    expiresAt: now + expiresIn * 1000,
    resendAt: now + resendIn * 1000,
  };
  window.sessionStorage.setItem(PENDING_VERIFICATION_KEY, JSON.stringify(pending));
}

function codeInput() {
  return screen.findByRole("textbox", { name: /Code de vérification/ });
}

describe("Code de vérification", () => {
  it("sans vérification en cours : liens vers l'inscription et la connexion", async () => {
    await renderRoute(PAGE, { session: null });
    await screen.findByRole("heading", { level: 1, name: "Aucune vérification en cours" });
    expect(screen.getByRole("link", { name: "Créer votre boutique" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Se connecter" })).toBeInTheDocument();
  });

  it("affiche l'adresse, le minuteur d'expiration et le renvoi inactif ; sans violation axe", async () => {
    storePending(45);
    const { container } = await renderRoute(PAGE, { session: null });
    await screen.findByText(`Saisissez le code à 6 chiffres envoyé à ${EMAIL}.`);
    expect(screen.getByText(/Le code expire dans (9:59|10:00)\./)).toBeVisible();
    expect(screen.getByRole("button", { name: /Renvoyer le code \(0:4[45]\)/ })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("code juste (6 chiffres saisis) : session ouverte, suite de l'inscription", async () => {
    storePending();
    let body: unknown;
    const user = makeShopUser({ state: "ONBOARDING", onboarding_step: "CHOOSE_DESIGN" });
    server.use(
      http.post(VERIFY, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeTokens(user));
      }),
    );
    const { router } = await renderRoute(PAGE, { session: null });
    await userEvent.type(await codeInput(), "482913");

    await waitFor(() => expect(router.state.location.pathname).toBe("/espace-boutique/bienvenue"));
    expect(body).toEqual({ email: EMAIL, code: "482913" });
    expect(getSessionState().status).toBe("authenticated");
    expect(readPendingVerification()).toBeNull();
  });

  it("code incorrect : essais restants sous le champ, le champ est vidé", async () => {
    storePending();
    server.use(
      http.post(VERIFY, () =>
        HttpResponse.json(apiErrorBody("OTP_INVALID", { attempts_left: 3 }), { status: 400 }),
      ),
    );
    await renderRoute(PAGE, { session: null });
    const input = await codeInput();
    await userEvent.type(input, "000000");
    expect(await screen.findByText("Code incorrect. Essais restants : 3.")).toBeVisible();
    expect(input).toHaveValue("");
  });

  it("code expiré : message, puis renvoi possible", async () => {
    storePending(-1, -1);
    server.use(
      http.post(VERIFY, () => HttpResponse.json(apiErrorBody("OTP_EXPIRED"), { status: 400 })),
    );
    await renderRoute(PAGE, { session: null });
    expect(await screen.findByText("Le code a expiré. Demandez un nouveau code.")).toBeVisible();
    await userEvent.type(await codeInput(), "123456");
    expect(await screen.findByText("Ce code a expiré. Demandez un nouveau code.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Renvoyer le code" })).toBeEnabled();
  });

  it("renvoi : nouveau code demandé, notification, minuteur relancé", async () => {
    storePending(-1);
    let body: unknown;
    server.use(
      http.post(RESEND, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ resend_available_in: 60 });
      }),
    );
    const user = userEvent.setup();
    await renderRoute(PAGE, { session: null });
    await user.click(await screen.findByRole("button", { name: "Renvoyer le code" }));

    expect(await screen.findByText(`Un nouveau code a été envoyé à ${EMAIL}.`)).toBeVisible();
    expect(body).toEqual({ email: EMAIL, purpose: "REGISTRATION" });
    expect(screen.getByRole("button", { name: /Renvoyer le code \(/ })).toBeDisabled();
  });

  it("renvoi trop tôt (429) : délai du serveur affiché", async () => {
    storePending(-1);
    server.use(
      http.post(RESEND, () =>
        HttpResponse.json(apiErrorBody("OTP_RESEND_TOO_SOON", { retry_after: 30 }), {
          status: 429,
        }),
      ),
    );
    const user = userEvent.setup();
    await renderRoute(PAGE, { session: null });
    await user.click(await screen.findByRole("button", { name: "Renvoyer le code" }));
    expect(
      await screen.findByText("Vous pourrez demander un nouveau code dans 30 s."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: /Renvoyer le code \(0:(29|30)\)/ })).toBeDisabled();
  });

  it("adresse déjà vérifiée : invitation à se connecter", async () => {
    storePending();
    server.use(
      http.post(VERIFY, () => HttpResponse.json(apiErrorBody("ALREADY_VERIFIED"), { status: 409 })),
    );
    await renderRoute(PAGE, { session: null });
    await userEvent.type(await codeInput(), "482913");
    expect(
      await screen.findByText("Cette adresse est déjà vérifiée. Vous pouvez vous connecter."),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Se connecter" })).toHaveAttribute(
      "href",
      "/connexion",
    );
  });
});
