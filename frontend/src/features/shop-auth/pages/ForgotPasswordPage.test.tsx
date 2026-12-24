import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { apiErrorBody } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

const FORGOT = "*/api/v1/auth/password/forgot/";
const VERIFY_CODE = "*/api/v1/auth/password/verify-code/";
const RESET = "*/api/v1/auth/password/reset/";
const NEW_PASSWORD = "Nouveau#Melhfa2027";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

type User = ReturnType<typeof userEvent.setup>;

function defaultHandlers() {
  server.use(
    http.post(FORGOT, () => HttpResponse.json({ otp_expires_in: 600, resend_available_in: 60 })),
    http.post(VERIFY_CODE, () =>
      HttpResponse.json({ reset_token: "jeton-de-test", expires_in: 900 }),
    ),
  );
}

async function toCodeStep(user: User) {
  await user.type(await screen.findByLabelText(/Adresse e-mail/), "aicha@example.com");
  await user.click(screen.getByRole("button", { name: "Recevoir un code" }));
  await screen.findByText(/un code à 6 chiffres vient d'y être envoyé/);
}

describe("Mot de passe oublié /mot-de-passe-oublie", () => {
  it("étape 1 accessible ; sans violation axe", async () => {
    const { container } = await renderRoute("/mot-de-passe-oublie", { session: null });
    await screen.findByRole("heading", { level: 1, name: "Mot de passe oublié" });
    expect(screen.getByText("Étape 1 sur 3")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("adresse invalide : refusée avant l'envoi", async () => {
    const user = userEvent.setup();
    await renderRoute("/mot-de-passe-oublie", { session: null });
    await user.type(await screen.findByLabelText(/Adresse e-mail/), "pas-une-adresse");
    await user.click(screen.getByRole("button", { name: "Recevoir un code" }));
    expect(screen.getByText("Indiquez une adresse e-mail valide.")).toBeVisible();
  });

  it("parcours complet : code, nouveau mot de passe, retour à la connexion avec confirmation", async () => {
    defaultHandlers();
    let resetBody: unknown;
    server.use(
      http.post(RESET, async ({ request }) => {
        resetBody = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    const { router } = await renderRoute("/mot-de-passe-oublie", { session: null });
    await toCodeStep(user);
    await user.type(screen.getByRole("textbox", { name: /Code de vérification/ }), "120734");

    await screen.findByLabelText(/^Nouveau mot de passe/);
    await user.type(screen.getByLabelText(/^Nouveau mot de passe/), NEW_PASSWORD);
    await user.type(screen.getByLabelText(/Confirmez le nouveau mot de passe/), NEW_PASSWORD);
    await user.click(screen.getByRole("button", { name: "Enregistrer le mot de passe" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/connexion"));
    expect(resetBody).toEqual({
      reset_token: "jeton-de-test",
      new_password: NEW_PASSWORD,
      new_password_confirm: NEW_PASSWORD,
    });
    expect(await screen.findByText("Mot de passe modifié")).toBeVisible();
  }, 15_000);

  it("code incorrect : essais restants sous le champ", async () => {
    defaultHandlers();
    server.use(
      http.post(VERIFY_CODE, () =>
        HttpResponse.json(apiErrorBody("OTP_INVALID", { attempts_left: 2 }), { status: 400 }),
      ),
    );
    const user = userEvent.setup();
    await renderRoute("/mot-de-passe-oublie", { session: null });
    await toCodeStep(user);
    await user.type(screen.getByRole("textbox", { name: /Code de vérification/ }), "000000");
    expect(await screen.findByText("Code incorrect. Essais restants : 2.")).toBeVisible();
  });

  it("délai dépassé (jeton invalide) : retour à l'étape 1 avec explication", async () => {
    defaultHandlers();
    server.use(
      http.post(RESET, () =>
        HttpResponse.json(apiErrorBody("RESET_TOKEN_INVALID"), { status: 400 }),
      ),
    );
    const user = userEvent.setup();
    await renderRoute("/mot-de-passe-oublie", { session: null });
    await toCodeStep(user);
    await user.type(screen.getByRole("textbox", { name: /Code de vérification/ }), "120734");
    await user.type(await screen.findByLabelText(/^Nouveau mot de passe/), NEW_PASSWORD);
    await user.type(screen.getByLabelText(/Confirmez le nouveau mot de passe/), NEW_PASSWORD);
    await user.click(screen.getByRole("button", { name: "Enregistrer le mot de passe" }));

    expect(
      await screen.findByText(
        "Le délai pour changer le mot de passe est dépassé. Recommencez la procédure.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Recevoir un code" })).toBeVisible();
  }, 15_000);

  it("mot de passe refusé par le serveur : message sous le champ", async () => {
    defaultHandlers();
    server.use(
      http.post(RESET, () =>
        HttpResponse.json(
          apiErrorBody("VALIDATION_ERROR", { new_password: ["Ce mot de passe est trop courant."] }),
          { status: 400 },
        ),
      ),
    );
    const user = userEvent.setup();
    await renderRoute("/mot-de-passe-oublie", { session: null });
    await toCodeStep(user);
    await user.type(screen.getByRole("textbox", { name: /Code de vérification/ }), "120734");
    await user.type(await screen.findByLabelText(/^Nouveau mot de passe/), NEW_PASSWORD);
    await user.type(screen.getByLabelText(/Confirmez le nouveau mot de passe/), NEW_PASSWORD);
    await user.click(screen.getByRole("button", { name: "Enregistrer le mot de passe" }));
    expect(await screen.findByText("Ce mot de passe est trop courant.")).toBeVisible();
  }, 15_000);
});
