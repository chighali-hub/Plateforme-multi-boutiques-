import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { apiErrorBody } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

import { readPendingVerification } from "../lib/pendingVerification";

const REGISTER = "*/api/v1/auth/shop/register/";
const RESEND = "*/api/v1/auth/otp/resend/";
const PASSWORD = "Melhfa#Bleue2026";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

type User = ReturnType<typeof userEvent.setup>;

const image = (name: string) => new File(["image"], name, { type: "image/png" });

/**
 * Champs d'un envoi multipart, relus dans le corps brut : dans Node, `request.formData()` ne sait
 * pas relire les fichiers venus de jsdom. Un fichier donne son nom de fichier.
 */
async function multipartFields(request: Request): Promise<Map<string, string>> {
  const body = await request.text();
  const fields = new Map<string, string>();
  const pattern =
    /name="([^"]+)"(?:; filename="([^"]*)")?\r\n(?:[^\r\n]+\r\n)*\r\n([\s\S]*?)\r\n--/g;
  for (const [, name = "", filename, value = ""] of body.matchAll(pattern)) {
    fields.set(name, filename ?? value);
  }
  return fields;
}

/** Champ visible (les trois étapes restent dans la page, une seule est affichée). */
function visibleField(label: RegExp): HTMLElement {
  const fields = screen.getAllByLabelText(label);
  const visible = fields.find((field) => field.closest("fieldset")?.hidden !== true);
  if (!visible) throw new Error(`Champ visible introuvable : ${label}`);
  return visible;
}

async function fillShopStep(user: User) {
  await user.type(visibleField(/Nom de la boutique/), "Aïcha Mode");
  await user.upload(visibleField(/^Logo/), image("logo.png"));
  await user.type(visibleField(/Description en français/), "Melhfas et parfums de qualité.");
  await user.type(visibleField(/Description en arabe/), "ملاحف وعطور عالية الجودة.");
  await user.type(visibleField(/^Adresse(?! e-mail)/), "Tevragh Zeina, Nouakchott");
}

async function fillContactStep(user: User, email = "aicha@example.com") {
  await user.type(visibleField(/Nom complet/), "Aïcha Mint Ahmed");
  await user.type(visibleField(/^Téléphone/), "36 12 34 56");
  await user.type(visibleField(/Adresse e-mail/), email);
  await user.type(visibleField(/^Mot de passe/), PASSWORD);
  await user.type(visibleField(/Confirmez le mot de passe/), PASSWORD);
}

async function fillIdentityStep(user: User) {
  await user.upload(visibleField(/recto/), image("recto.png"));
  await user.upload(visibleField(/verso/), image("verso.png"));
}

/**
 * Titre de l'étape affichée. Délai élargi : sous la charge de la suite complète avec couverture,
 * le grand formulaire peut mettre plus d'une seconde à passer d'une étape à l'autre.
 */
const findStep = (name: string) =>
  screen.findByRole("heading", { level: 2, name }, { timeout: 5000 });

const next = (user: User) => user.click(screen.getByRole("button", { name: "Continuer" }));

describe("Inscription /creer-ma-boutique", () => {
  it("trois étapes annoncées, l'étape 1 affichée ; sans violation axe", async () => {
    const { container } = await renderRoute("/creer-ma-boutique", { session: null });
    await screen.findByRole("heading", { level: 1, name: "Créer votre boutique" });
    expect(screen.getByRole("heading", { level: 2, name: "Votre boutique" })).toBeVisible();
    expect(visibleField(/Description en arabe/)).toHaveAttribute("dir", "rtl");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("étape incomplète : erreurs sous les champs, on reste sur l'étape", async () => {
    const user = userEvent.setup();
    await renderRoute("/creer-ma-boutique", { session: null });
    await findStep("Votre boutique");
    await next(user);

    expect(screen.getByText("Corrigez les champs signalés pour continuer.")).toBeVisible();
    expect(screen.getByText("Ajoutez le logo de la boutique.")).toBeVisible();
    expect(
      screen.getAllByText("La description doit faire entre 10 et 500 caractères."),
    ).toHaveLength(2);
    expect(screen.getByRole("heading", { level: 2, name: "Votre boutique" })).toBeVisible();
  });

  it("mot de passe trop faible et confirmation différente : refusés à l'étape 2", async () => {
    const user = userEvent.setup();
    await renderRoute("/creer-ma-boutique", { session: null });
    await findStep("Votre boutique");
    await fillShopStep(user);
    await next(user);
    await findStep("Vos coordonnées");

    await user.type(visibleField(/^Mot de passe/), "12345678");
    expect(screen.getByText("Robustesse : faible")).toBeVisible();
    await user.type(visibleField(/Confirmez le mot de passe/), "1234");
    await next(user);
    expect(
      screen.getByText("Le mot de passe ne peut pas contenir uniquement des chiffres."),
    ).toBeVisible();
    expect(screen.getByText("Les deux mots de passe ne sont pas identiques.")).toBeVisible();
  });

  it("parcours complet : envoi multipart, puis page du code", async () => {
    let form: Map<string, string> | undefined;
    server.use(
      http.post(REGISTER, async ({ request }) => {
        form = await multipartFields(request);
        return HttpResponse.json(
          { email: "aicha@example.com", otp_expires_in: 600, resend_available_in: 60 },
          { status: 201 },
        );
      }),
    );
    const user = userEvent.setup();
    const { router } = await renderRoute("/creer-ma-boutique", { session: null });
    await findStep("Votre boutique");
    await fillShopStep(user);
    await next(user);
    await findStep("Vos coordonnées");
    await fillContactStep(user, "Aicha@Example.com");
    expect(screen.getByText("Robustesse : élevée")).toBeVisible();
    await next(user);
    await findStep("Vérification d'identité");
    expect(
      screen.getByText("Vos documents ne sont visibles que par l'administrateur."),
    ).toBeVisible();
    await fillIdentityStep(user);
    await user.click(screen.getByRole("button", { name: "Créer ma boutique" }));

    await waitFor(
      () => expect(router.state.location.pathname).toBe("/creer-ma-boutique/verification"),
      { timeout: 5000 },
    );
    expect(form?.get("shop_name")).toBe("Aïcha Mode");
    expect(form?.get("phone")).toBe("36123456");
    expect(form?.get("whatsapp")).toBe("36123456");
    expect(form?.get("email")).toBe("aicha@example.com");
    expect(form?.get("password_confirm")).toBe(PASSWORD);
    expect(form?.get("logo")).toBe("logo.png");
    expect(form?.get("id_card_front")).toBe("recto.png");
    expect(form?.get("id_card_back")).toBe("verso.png");
    expect(readPendingVerification()?.email).toBe("aicha@example.com");
  }, 20_000);

  it("retour en arrière : saisies et logo conservés", async () => {
    const user = userEvent.setup();
    await renderRoute("/creer-ma-boutique", { session: null });
    await findStep("Votre boutique");
    await fillShopStep(user);
    await next(user);
    await findStep("Vos coordonnées");
    await user.click(screen.getByRole("button", { name: "Retour" }));

    expect(screen.getByRole("heading", { level: 2, name: "Votre boutique" })).toBeVisible();
    expect(visibleField(/Nom de la boutique/)).toHaveValue("Aïcha Mode");
    expect(screen.getByText(/logo\.png/)).toBeInTheDocument();
  }, 15_000);

  it("WhatsApp différent : second numéro demandé et envoyé", async () => {
    let form: Map<string, string> | undefined;
    server.use(
      http.post(REGISTER, async ({ request }) => {
        form = await multipartFields(request);
        return HttpResponse.json(
          { email: "aicha@example.com", otp_expires_in: 600, resend_available_in: 60 },
          { status: 201 },
        );
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/creer-ma-boutique", { session: null });
    await findStep("Votre boutique");
    await fillShopStep(user);
    await next(user);
    await findStep("Vos coordonnées");
    await fillContactStep(user);
    await user.click(screen.getByLabelText("Mon numéro WhatsApp est le même"));
    await user.type(visibleField(/Numéro WhatsApp/), "44 55 66 77");
    await next(user);
    await findStep("Vérification d'identité");
    await fillIdentityStep(user);
    await user.click(screen.getByRole("button", { name: "Créer ma boutique" }));

    await waitFor(() => expect(form?.get("whatsapp")).toBe("44556677"), { timeout: 5000 });
  }, 20_000);

  it("e-mail déjà utilisé, compte non vérifié : retour à l'étape 2 et « Recevoir un nouveau code »", async () => {
    let resent: unknown;
    server.use(
      http.post(REGISTER, () =>
        HttpResponse.json(apiErrorBody("EMAIL_ALREADY_USED", { is_verified: false }), {
          status: 409,
        }),
      ),
      http.post(RESEND, async ({ request }) => {
        resent = await request.json();
        return HttpResponse.json({ resend_available_in: 60 });
      }),
    );
    const user = userEvent.setup();
    const { router } = await renderRoute("/creer-ma-boutique", { session: null });
    await findStep("Votre boutique");
    await fillShopStep(user);
    await next(user);
    await findStep("Vos coordonnées");
    await fillContactStep(user);
    await next(user);
    await findStep("Vérification d'identité");
    await fillIdentityStep(user);
    await user.click(screen.getByRole("button", { name: "Créer ma boutique" }));

    expect(await screen.findByText("Cette adresse e-mail est déjà utilisée.")).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "Vos coordonnées" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Recevoir un nouveau code" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/creer-ma-boutique/verification"),
    );
    expect(resent).toEqual({ email: "aicha@example.com", purpose: "REGISTRATION" });
  }, 20_000);

  it("champ refusé par le serveur : retour à son étape avec le message du serveur", async () => {
    server.use(
      http.post(REGISTER, () =>
        HttpResponse.json(
          apiErrorBody("VALIDATION_ERROR", { shop_name: ["Ce nom est déjà pris."] }),
          { status: 400 },
        ),
      ),
    );
    const user = userEvent.setup();
    await renderRoute("/creer-ma-boutique", { session: null });
    await findStep("Votre boutique");
    await fillShopStep(user);
    await next(user);
    await findStep("Vos coordonnées");
    await fillContactStep(user);
    await next(user);
    await findStep("Vérification d'identité");
    await fillIdentityStep(user);
    await user.click(screen.getByRole("button", { name: "Créer ma boutique" }));

    expect(await screen.findByText("Ce nom est déjà pris.")).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "Votre boutique" })).toBeVisible();
  }, 20_000);
});
