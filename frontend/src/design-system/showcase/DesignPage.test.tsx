import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";

async function openDesignPage(options: Parameters<typeof renderRoute>[1] = {}) {
  const rendered = await renderRoute("/_design", { session: null, ...options });
  // Premier affichage : page et textes chargés à la demande, compilés à la volée par Vite ;
  // sous la charge de la suite complète, cela peut dépasser la seconde d'attente par défaut.
  await screen.findByRole("heading", { level: 1 }, { timeout: 15_000 });
  return rendered;
}

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

// Page entière (une centaine de composants) : premier chargement et analyse axe plus longs que
// le délai par défaut de 5 s quand toute la suite tourne avec la couverture.
describe("page /_design (développement seulement)", { timeout: 30_000 }, () => {
  it("présente la partie A, avec le titre de l'onglet", async () => {
    await openDesignPage();
    expect(screen.getByRole("heading", { level: 1, name: "Système de design" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "Partie A : fondations" })).toBeVisible();
    for (const title of [
      "Couleurs : rôles du design system",
      "Couleurs choisies par une boutique",
      "Montants et dates",
      "Boutons",
      "Chargement",
      "Langue et thème",
    ]) {
      expect(screen.getByRole("region", { name: title })).toBeVisible();
    }
    await waitFor(() =>
      expect(document.title).toBe("Système de design · Plateforme multi-boutiques"),
    );
  });

  it("montre chaque variante de bouton, les montants et les couleurs de boutique", async () => {
    await openDesignPage();
    const buttons = within(screen.getByRole("region", { name: "Boutons" }));
    for (const name of ["Principal", "Secondaire", "Contour", "Discret", "Destructif", "Lien"]) {
      expect(buttons.getByRole("button", { name })).toBeVisible();
    }
    expect(buttons.getByRole("button", { name: "Rechercher" })).toBeVisible();
    expect(
      buttons.getByRole("link", { name: "Lien avec l'apparence d'un bouton" }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByText("2 500 MRU")).toBeVisible();
    expect(screen.getByText("#059669 → #05875F")).toBeVisible();
  });

  it("bascule entre les thèmes Oasis et Registre", async () => {
    const user = userEvent.setup();
    const { container } = await openDesignPage();
    const space = within(screen.getByRole("group", { name: "Thème de l'espace" }));
    const shell = container.querySelector("[data-space]");
    expect(shell).toHaveAttribute("data-space", "public");
    expect(space.getByRole("radio", { name: "Oasis (site public, boutique)" })).toBeChecked();

    await user.click(space.getByRole("radio", { name: "Registre (administration)" }));
    expect(shell).toHaveAttribute("data-space", "admin");
    await user.click(space.getByRole("radio", { name: "Oasis (site public, boutique)" }));
    expect(shell).toHaveAttribute("data-space", "public");
  });

  it("simule un envoi : bouton en chargement pendant 2 s", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await openDesignPage();
      const button = screen.getByRole("button", { name: "Simuler un envoi (2 s)" });
      expect(button).not.toHaveAttribute("aria-busy");
      await user.click(button);
      expect(button).toHaveAttribute("aria-busy", "true");
      await act(() => vi.advanceTimersByTimeAsync(2000));
      expect(button).not.toHaveAttribute("aria-busy");
    } finally {
      vi.useRealTimers();
    }
  });

  it("fait avancer et remet à zéro les barres de progression", async () => {
    const user = userEvent.setup();
    await openDesignPage();
    const upload = screen.getByRole("progressbar", { name: "Envoi de l'image" });
    expect(upload).toHaveAttribute("value", "40");
    expect(upload).toHaveAttribute("aria-valuetext", "48 / 120 Mo");

    const advance = screen.getByRole("button", { name: "Avancer de 10 %" });
    for (let step = 0; step < 6; step += 1) await user.click(advance);
    expect(upload).toHaveAttribute("value", "100");
    expect(advance).toBeDisabled();
    expect(screen.getByText("100 %")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Recommencer" }));
    expect(upload).toHaveAttribute("value", "0");
    expect(
      screen.getByRole("progressbar", { name: "Rechargement en arrière-plan" }),
    ).not.toHaveAttribute("value");
  });

  it("en arabe : page de droite à gauche, textes traduits, chiffres latins", async () => {
    await openDesignPage({ lang: "ar" });
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(screen.getByRole("heading", { level: 1, name: "نظام التصميم" })).toBeVisible();
    expect(screen.getByText("2.500 MRU")).toBeVisible();
  });

  it("passe en arabe depuis la barre d'outils et revient au français", async () => {
    const user = userEvent.setup();
    await openDesignPage();
    const toolbar = within(screen.getByRole("group", { name: "Réglages de l'aperçu" }));
    await user.click(toolbar.getByRole("button", { name: "العربية" }));
    expect(await screen.findByRole("heading", { level: 1, name: "نظام التصميم" })).toBeVisible();
    await user.click(toolbar.getByRole("button", { name: "Français" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Système de design" }),
    ).toBeVisible();
  });

  it("présente la partie B : chaque champ dans ses cinq états", async () => {
    await openDesignPage();
    expect(
      screen.getByRole("heading", { level: 2, name: "Partie B : champs de formulaire" }),
    ).toBeVisible();
    for (const title of [
      "Champs de texte",
      "Code, téléphone et montant",
      "Image et couleur",
      "Listes, cases et interrupteurs",
      "Formulaire d'essai",
    ]) {
      expect(screen.getByRole("region", { name: title })).toBeVisible();
    }
    for (const state of ["vide", "rempli", "en erreur", "obligatoire", "désactivé"]) {
      expect(screen.getByRole("textbox", { name: `Téléphone · ${state}` })).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: `Ville · ${state}` })).toBeInTheDocument();
    }
    expect(screen.getByRole("textbox", { name: "Prix · rempli" })).toHaveValue("2 500");
    expect(screen.getByRole("textbox", { name: "Téléphone · désactivé" })).toBeDisabled();
  });

  it("formulaire d'essai : numéro normalisé et montant entier transmis", async () => {
    const user = userEvent.setup();
    await openDesignPage();
    const form = within(screen.getByRole("form", { name: "Formulaire d'essai" }));
    await user.type(form.getByRole("textbox", { name: "Téléphone" }), "+222 36 12 34 56");
    await user.type(form.getByRole("textbox", { name: "Prix" }), "2 500");
    await user.click(form.getByRole("checkbox", { name: /J'accepte/ }));
    await user.click(form.getByRole("textbox", { name: "Code reçu par SMS" }));
    await user.paste("482913");
    // La ville est obligatoire : envoi bloqué par le navigateur tant qu'elle manque.
    await user.click(form.getByRole("button", { name: "Afficher les valeurs" }));
    expect(form.queryByText("Valeurs transmises")).not.toBeInTheDocument();
    await user.click(form.getByRole("combobox", { name: "Ville" }));
    await user.click(await form.findByRole("option", { name: "Kiffa" }));
    await user.click(form.getByRole("button", { name: "Afficher les valeurs" }));
    const sent = form.getByText(/"phone"/);
    expect(sent.textContent).toContain('"phone": "36123456"');
    expect(sent.textContent).toContain('"price": "2500"');
    expect(sent.textContent).toContain('"city": "kiffa"');
    expect(sent.textContent).toContain('"code": "482913"');
    await user.click(form.getByRole("button", { name: "Effacer" }));
    expect(form.queryByText("Valeurs transmises")).not.toBeInTheDocument();
  });

  it("image choisie : aperçu puis envoi simulé jusqu'à 100 %", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await openDesignPage();
      const input = screen.getByLabelText("Photo du produit · rempli");
      await user.upload(input, new File(["x"], "robe.png", { type: "image/png" }));
      const bar = screen.getByRole("progressbar", { name: "Envoi du fichier" });
      expect(bar).toHaveAttribute("value", "0");
      for (let step = 0; step < 10; step += 1) await act(() => vi.advanceTimersByTimeAsync(300));
      expect(bar).toHaveAttribute("value", "100");
      await user.click(screen.getByRole("button", { name: "Retirer le fichier" }));
      expect(screen.queryByRole("progressbar", { name: "Envoi du fichier" })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("présente la partie C et déclenche chaque type de notification", async () => {
    const user = userEvent.setup();
    await openDesignPage();
    expect(
      screen.getByRole("heading", { level: 2, name: "Partie C : fenêtres, navigation et retours" }),
    ).toBeVisible();
    for (const title of [
      "Fenêtres et tiroirs",
      "Panneaux, infobulles et menus",
      "Notifications et bandeaux",
      "Navigation",
    ]) {
      expect(screen.getByRole("region", { name: title })).toBeVisible();
    }
    const feedback = within(screen.getByRole("region", { name: "Notifications et bandeaux" }));
    await user.click(feedback.getByRole("button", { name: "Succès" }));
    const success = await screen.findByText("Produit enregistré");
    expect(success.closest("[role]")).toHaveAttribute("role", "status");
    await user.click(feedback.getByRole("button", { name: "Erreur" }));
    const error = await screen.findByText("Une erreur est survenue, réessayez");
    expect(error.closest("[role]")).toHaveAttribute("role", "alert");
  });

  it("partie C : fenêtre avec liste, confirmation avec motif, tiroir, pagination", async () => {
    const user = userEvent.setup();
    const { container } = await openDesignPage();
    const overlays = within(screen.getByRole("region", { name: "Fenêtres et tiroirs" }));

    await user.click(overlays.getByRole("button", { name: "Modifier l'adresse" }));
    const dialog = screen.getByRole("dialog", { name: "Adresse de livraison" });
    expect(dialog.closest("[data-space]")).toBe(container.querySelector("[data-space]"));
    await user.click(within(dialog).getByRole("combobox", { name: "Ville" }));
    await user.click(await within(dialog).findByRole("option", { name: "Atar" }));
    expect(within(dialog).getByRole("combobox", { name: "Ville" })).toHaveTextContent("Atar");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(overlays.getByRole("button", { name: "Bloquer la boutique" }));
    const confirm = screen.getByRole("alertdialog", { name: "Bloquer la boutique TechShop ?" });
    const reason = within(confirm).getByRole("textbox", { name: "Motif du blocage" });
    expect(reason).toHaveFocus();
    await user.click(within(confirm).getByRole("button", { name: "Bloquer la boutique" }));
    expect(reason).toHaveAccessibleDescription(/au moins 5 caractères/);
    await user.click(within(confirm).getByRole("button", { name: "Annuler" }));

    await user.click(overlays.getByRole("button", { name: "Panier" }));
    expect(screen.getByRole("dialog", { name: "Votre panier" })).toBeVisible();
    await user.keyboard("{Escape}");

    const navigation = within(screen.getByRole("region", { name: "Navigation" }));
    expect(navigation.getByText("1 à 20 sur 69")).toBeInTheDocument();
    await user.click(
      navigation.getAllByRole("button", { name: "Page suivante" })[0] as HTMLElement,
    );
    expect(navigation.getByText("21 à 40 sur 69")).toBeInTheDocument();
    await user.click(navigation.getByRole("button", { name: "Étape suivante" }));
    expect(navigation.getByText("Étape 3 sur 3")).toBeInTheDocument();
  });

  for (const [lang, theme] of [
    ["fr", "light"],
    ["ar", "dark"],
  ] as const) {
    it(`aucune violation axe grave (${lang}, ${theme}, Oasis puis Registre)`, async () => {
      const user = userEvent.setup();
      const { container } = await openDesignPage({ lang, theme });
      expect(await axe(container)).toHaveNoViolations();
      const registre = lang === "ar" ? "السجل (الإدارة)" : "Registre (administration)";
      await user.click(screen.getByRole("radio", { name: registre }));
      expect(await axe(container)).toHaveNoViolations();
    });
  }
});
