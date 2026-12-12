import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { TABLE_MEDIA_QUERY } from "@/design-system/components/DataTable";
import { type Space, SpaceRoot } from "@/design-system/components/SpaceRoot";
import { Toasts } from "@/design-system/components/Toasts";
import { i18n, type Language } from "@/shared/i18n";
import { axe } from "@/test/axe";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute, renderWithProviders } from "@/test/render";

import { CardsGallery } from "./CardsGallery";
import { ChoiceFieldsGallery } from "./ChoiceFieldsGallery";
import { DashboardCardsGallery } from "./DashboardCardsGallery";
import { ErrorBoundaryDemo } from "./ErrorBoundaryDemo";
import { IllustrationGallery } from "./IllustrationGallery";
import { FileColorGallery } from "./FileColorGallery";
import { NumberFieldsGallery } from "./NumberFieldsGallery";
import { PartA } from "./PartA";
import { PartC } from "./PartC";
import { SkeletonsGallery } from "./SkeletonsGallery";
import { StatesGallery } from "./StatesGallery";
import { StatusContactGallery } from "./StatusContactGallery";
import { TableGallery } from "./TableGallery";
import { TextFieldsGallery } from "./TextFieldsGallery";
import { TrialForm } from "./TrialForm";

/*
 * Délais de la page /_design (partie D, décision PB.10 n° 2). Cause mesurée : le rendu de la page
 * entière (plus de 200 composants) prend à lui seul 1,2 à 2,6 s dans jsdom, après le chargement.
 * Le préchargement ne suffit donc pas : chaque partie est testée seule (0,2 à 0,3 s de rendu,
 * délais par défaut), les parties B et D section par section (sous la charge de la suite avec
 * la couverture, leur analyse axe entière prenait 8 à 10 s et 4 à 5,5 s) ; seuls les tests de
 * la page elle-même la rendent entière.
 */

/** Rendu de la page entière, mesuré à 2,6 s au plus avec la couverture, ×3 sous charge. */
const PAGE_RENDER_TIMEOUT = 10_000;

/** Parties A et C entières ; parties B et D section par section. */
const SHOWCASES = {
  A: PartA,
  "B · texte": TextFieldsGallery,
  "B · nombres": NumberFieldsGallery,
  "B · image et couleur": FileColorGallery,
  "B · listes": ChoiceFieldsGallery,
  "B · formulaire": TrialForm,
  C: PartC,
  "D · cartes": CardsGallery,
  "D · chiffres": DashboardCardsGallery,
  "D · états": StatusContactGallery,
  "D · tableau": TableGallery,
  "4 · états": StatesGallery,
  "4 · squelettes": SkeletonsGallery,
  "4 · pages": ErrorBoundaryDemo,
  "4 · illustrations": IllustrationGallery,
} satisfies Record<string, ComponentType>;

type Showcase = keyof typeof SHOWCASES;

async function openDesignPage(options: Parameters<typeof renderRoute>[1] = {}) {
  const rendered = await renderRoute("/_design", { session: null, ...options });
  await screen.findByRole("heading", { level: 1 }, { timeout: PAGE_RENDER_TIMEOUT });
  return rendered;
}

/** Une partie (ou section) seule, dans un espace (Oasis ou Registre), avec les notifications. */
async function openPart(
  showcases: Showcase | Showcase[],
  options: { lang?: Language; theme?: "light" | "dark"; space?: Space } = {},
) {
  const parts = Array.isArray(showcases) ? showcases : [showcases];
  const rendered = await renderWithProviders(
    <SpaceRoot space={options.space ?? "public"} className="bg-bg text-text">
      {parts.map((name) => {
        const Part = SHOWCASES[name];
        return <Part key={name} />;
      })}
      <Toasts />
    </SpaceRoot>,
    options,
  );
  await waitFor(() =>
    expect(rendered.container.querySelector("[data-space]")?.firstElementChild).not.toBeNull(),
  );
  return rendered;
}

/** Écran d'ordinateur : le tableau de la partie D remplace les cartes du téléphone. */
function wideScreen() {
  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) =>
      ({
        matches: query === TABLE_MEDIA_QUERY,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

// Page et textes chargés à la demande : préchargés une fois, hors des attentes des tests.
beforeAll(async () => {
  await Promise.all([
    preloadLazyModules(),
    import("./DesignPage"),
    i18n.reloadResources(["fr", "ar"], ["design"]),
  ]);
}, PRELOAD_TIMEOUT);

describe(
  "page /_design entière (développement seulement)",
  { timeout: 2 * PAGE_RENDER_TIMEOUT },
  () => {
    it("titre, quatre parties et titre de l'onglet", async () => {
      await openDesignPage();
      expect(screen.getByRole("heading", { level: 1, name: "Système de design" })).toBeVisible();
      for (const title of [
        "Partie A : fondations",
        "Partie B : champs de formulaire",
        "Partie C : fenêtres, navigation et retours",
        "Partie D : affichage des données",
        "Phase 4, partie 1 : états et pages d'erreur",
        "Phase 4, partie 2 : les 31 illustrations",
      ]) {
        expect(screen.getByRole("heading", { level: 2, name: title })).toBeVisible();
      }
      // Sections des parties B et D (leurs tests rendent chaque section seule).
      for (const title of [
        "Champs de texte",
        "Code, téléphone et montant",
        "Image et couleur",
        "Listes, cases et interrupteurs",
        "Formulaire d'essai",
        "Cartes",
        "Chiffres clés et abonnement",
        "États et contacts",
        "Tableau de données",
        "États vides, d'erreur et de succès",
        "Squelettes types",
        "Pages globales et ErrorBoundary",
        "Illustrations d'état",
      ]) {
        expect(screen.getByRole("region", { name: title })).toBeVisible();
      }
      await waitFor(() =>
        expect(document.title).toBe("Système de design · Plateforme multi-boutiques"),
      );
    });

    it("phase 4 : le bouton provoque une erreur, l'ErrorBoundary affiche l'état d'erreur", async () => {
      const user = userEvent.setup();
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      await openDesignPage();
      await user.click(screen.getByRole("button", { name: "Provoquer une erreur" }));
      const heading = await screen.findByRole("heading", {
        level: 1,
        name: "Une erreur est survenue",
      });
      expect(heading.closest("[data-space]")).toHaveAttribute("data-space", "public");
      expect(screen.getByRole("button", { name: "Réessayer" })).toBeVisible();
      expect(screen.queryByText(/Erreur de démonstration/)).not.toBeInTheDocument();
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

    it("passe en arabe depuis la barre d'outils (droite à gauche, chiffres latins) et revient", async () => {
      const user = userEvent.setup();
      await openDesignPage();
      const toolbar = within(screen.getByRole("group", { name: "Réglages de l'aperçu" }));
      await user.click(toolbar.getByRole("button", { name: "العربية" }));
      expect(
        await screen.findByRole(
          "heading",
          { level: 1, name: "نظام التصميم" },
          { timeout: PAGE_RENDER_TIMEOUT },
        ),
      ).toBeVisible();
      expect(document.documentElement).toHaveAttribute("dir", "rtl");
      expect(screen.getAllByText("2 500 MRU")[0]).toBeVisible();
      await user.click(toolbar.getByRole("button", { name: "Français" }));
      expect(
        await screen.findByRole(
          "heading",
          { level: 1, name: "Système de design" },
          { timeout: PAGE_RENDER_TIMEOUT },
        ),
      ).toBeVisible();
    });
  },
);

describe("partie A : fondations", () => {
  it("sections de la partie A", async () => {
    await openPart("A");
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
  });

  it("montre chaque variante de bouton, les montants et les couleurs de boutique", async () => {
    await openPart("A");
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

  it("simule un envoi : bouton en chargement pendant 2 s", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await openPart("A");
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
    await openPart("A");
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
});

describe("partie B : champs de formulaire", () => {
  it("présente la partie B : chaque champ dans ses cinq états", async () => {
    await openPart(["B · nombres", "B · listes"]);
    for (const state of ["vide", "rempli", "en erreur", "obligatoire", "désactivé"]) {
      expect(screen.getByRole("textbox", { name: `Téléphone · ${state}` })).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: `Ville · ${state}` })).toBeInTheDocument();
    }
    expect(screen.getByRole("textbox", { name: "Prix · rempli" })).toHaveValue("2 500");
    expect(screen.getByRole("textbox", { name: "Téléphone · désactivé" })).toBeDisabled();
  });

  it("formulaire d'essai : numéro normalisé et montant entier transmis", async () => {
    const user = userEvent.setup();
    await openPart("B · formulaire");
    const form = within(screen.getByRole("form", { name: "Formulaire d'essai" }));
    await user.type(form.getByRole("textbox", { name: "Téléphone" }), "+222 36 12 34 56");
    await user.type(form.getByRole("textbox", { name: "Prix" }), "2 500");
    await user.click(form.getByRole("checkbox", { name: /J'accepte/ }));
    await user.click(form.getByRole("textbox", { name: "Code reçu par e-mail" }));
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
      await openPart("B · image et couleur");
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
});

describe("partie C : fenêtres, navigation et retours", () => {
  it("présente la partie C et déclenche chaque type de notification", async () => {
    const user = userEvent.setup();
    await openPart("C");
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
    const { container } = await openPart("C");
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
});

describe("partie D : affichage des données", () => {
  it("cartes, chiffres clés, états et contacts", async () => {
    const user = userEvent.setup();
    await openPart(["D · cartes", "D · chiffres", "D · états"]);
    await user.click(screen.getByRole("button", { name: "Ajouter Melhfa bleue royale au panier" }));
    expect(screen.getByRole("group", { name: "Quantité de Melhfa bleue royale" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Aïcha Mode/ })).toHaveTextContent("280 produits");
    expect(screen.getAllByRole("region", { name: "Mon abonnement" })).toHaveLength(3);
    expect(screen.getByText("Expire dans 3 j")).toBeVisible();
    expect(screen.getByRole("link", { name: "Appeler le 36 12 34 56" })).toHaveAttribute(
      "href",
      "tel:+22236123456",
    );
  });

  it("tableau : tri, sélection, actions groupées, pages, fiche, état vide", async () => {
    wideScreen();
    const user = userEvent.setup();
    const { router, container } = await openPart("D · tableau");
    const tableRegion = within(container);
    const table = tableRegion.getByRole("table", { name: "Boutiques de la plateforme" });
    expect(tableRegion.getByText("1 à 5 sur 23")).toBeInTheDocument();
    await user.click(within(table).getByRole("button", { name: "Revenu du mois" }));
    expect(within(table).getByRole("columnheader", { name: /Revenu du mois/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    await user.click(tableRegion.getByRole("checkbox", { name: "Tout sélectionner" }));
    const bar = tableRegion.getByRole("toolbar", { name: "Actions groupées" });
    expect(bar).toHaveTextContent("5 lignes sélectionnées");
    await user.click(within(bar).getByRole("button", { name: "Valider" }));
    expect(await screen.findByText("Boutiques validées : 5")).toBeInTheDocument();
    await user.click(tableRegion.getByRole("button", { name: "Page suivante" }));
    expect(tableRegion.getByText("6 à 10 sur 23")).toBeInTheDocument();
    const firstLink = within(table).getAllByRole("link", { name: /^Ouvrir la fiche de/ })[0];
    await user.click(firstLink as HTMLElement);
    expect(router.state.location.search).toMatch(/^\?boutique=\d+$/);
    await user.click(tableRegion.getByRole("switch", { name: "Afficher l'état vide" }));
    expect(tableRegion.getByText("Aucune boutique ne correspond à ces filtres.")).toBeVisible();
  });

  it("sur téléphone, le tableau devient une liste de cartes", async () => {
    const { container } = await openPart("D · tableau");
    const region = within(container);
    expect(region.queryByRole("table")).not.toBeInTheDocument();
    expect(
      region.getAllByRole("listitem").filter((item) => item.closest("ul[aria-label]")),
    ).toHaveLength(5);
  });
});

describe("phase 4, partie 1 : états et squelettes", () => {
  it("états vides, d'erreur, de succès et erreurs en ligne", async () => {
    const user = userEvent.setup();
    const { container } = await openPart("4 · états");
    expect(screen.getByRole("heading", { name: "Aucune commande pour l'instant" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Une erreur est survenue" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Vous êtes hors connexion" })).toBeVisible();
    expect(screen.getByText("E-mail ou mot de passe incorrect.").closest("[role]")).toHaveAttribute(
      "role",
      "alert",
    );
    // Emplacement d'illustration de démonstration, décoratif.
    expect(container.querySelector("[aria-hidden='true'] > svg")).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Réessayer" })[0] as HTMLElement);
    expect(await screen.findByText("Nouvelle tentative lancée")).toBeInTheDocument();

    const check = () =>
      screen.getByRole("heading", { name: "Commande envoyée" }).closest("section");
    const before = check();
    await user.click(screen.getByRole("button", { name: "Rejouer l'animation" }));
    // Nouvelle coche montée : l'animation repart.
    expect(check()).not.toBe(before);
  });

  it("squelettes dans des zones « Chargement… » ; liens vers les pages réelles", async () => {
    await openPart(["4 · squelettes", "4 · pages"]);
    const zones = screen.getAllByText("Chargement…");
    expect(zones).toHaveLength(5);
    for (const zone of zones) {
      expect(zone).toHaveAttribute("role", "status");
      expect(zone.parentElement).toHaveAttribute("aria-busy", "true");
    }
    expect(screen.getByRole("link", { name: "Une page qui n'existe pas" })).toHaveAttribute(
      "href",
      "/page-qui-n-existe-pas",
    );
    expect(screen.getByRole("link", { name: "Compte expiré" })).toHaveAttribute(
      "href",
      "/compte-expire",
    );
    expect(screen.getByRole("link", { name: "Compte bloqué" })).toHaveAttribute(
      "href",
      "/compte-bloque",
    );
  });
});

describe("phase 4, partie 2 : galerie des illustrations", () => {
  it("31 illustrations par famille, avec nom, sujet, identifiant et taille", async () => {
    const { container } = await openPart("4 · illustrations");
    expect(container.querySelectorAll("ul.grid > li")).toHaveLength(31);
    for (const family of [
      "États vides (12)",
      "Erreurs (10)",
      "Succès (5)",
      "Attente et onboarding (4)",
    ]) {
      expect(screen.getByRole("heading", { name: family })).toBeVisible();
    }
    const cart = screen.getByText("EmptyCartIllustration").closest("li") as HTMLElement;
    expect(cart).toHaveTextContent("Un panier tressé vide");
    expect(cart).toHaveTextContent(/empty-cart · \d[\d\u202f]* octets/);
    expect(cart.querySelector("[aria-hidden='true'] > svg")).not.toBeNull();
    expect(screen.getByText("Error404Illustration").closest("li")).toHaveTextContent(
      "retournée en arabe",
    );
  });

  it("en arabe : sujets traduits", async () => {
    await openPart("4 · illustrations", { lang: "ar" });
    expect(screen.getByText("سلة مضفورة فارغة")).toBeVisible();
  });
});

describe("accessibilité de /_design (axe-core)", () => {
  for (const part of Object.keys(SHOWCASES) as Showcase[]) {
    for (const [lang, theme] of [
      ["fr", "light"],
      ["ar", "dark"],
    ] as const) {
      for (const space of ["public", "admin"] as const) {
        it(`partie ${part} : aucune violation grave (${lang}, ${theme}, ${space === "admin" ? "Registre" : "Oasis"})`, async () => {
          if (part === "D · tableau") wideScreen();
          const { container } = await openPart(part, { lang, theme, space });
          expect(await axe(container)).toHaveNoViolations();
        });
      }
    }
  }
});
