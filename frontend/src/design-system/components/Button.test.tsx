import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ArrowRight, Plus } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Button } from "./Button";
import { buttonVariants, DIRECTIONAL_ICON } from "./buttonVariants";

const VARIANTS = ["primary", "secondary", "outline", "ghost", "danger", "link"] as const;
const SIZES = ["sm", "md", "lg", "dense"] as const;

describe("Button : rendu et variantes", () => {
  it("est un bouton natif de type « button » par défaut, variante principale", async () => {
    await renderWithProviders(<Button>Enregistrer</Button>);
    const button = screen.getByRole("button", { name: "Enregistrer" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("bg-primary", "text-primary-fg", "h-11", "sm:h-10");
    expect(button).not.toHaveAttribute("aria-busy");
  });

  it.each(VARIANTS)("variante %s : rôles du design system", async (variant) => {
    await renderWithProviders(<Button variant={variant}>Action</Button>);
    const expected = {
      primary: "bg-primary",
      secondary: "bg-secondary",
      outline: "border-border-input",
      ghost: "text-text",
      danger: "bg-danger-solid",
      link: "text-primary",
    }[variant];
    expect(screen.getByRole("button", { name: "Action" })).toHaveClass(expected);
  });

  it("le bouton destructif porte son propre texte (blanc sur danger-solid, 09 §15)", async () => {
    await renderWithProviders(<Button variant="danger">Bloquer</Button>);
    expect(screen.getByRole("button", { name: "Bloquer" })).toHaveClass("text-danger-solid-fg");
  });

  it("le bouton secondaire prend un contour dans l'admin (09 §20)", () => {
    expect(buttonVariants({ variant: "secondary" })).toContain(
      "in-data-[space=admin]:border-border-input",
    );
  });

  it.each(SIZES)("taille %s", async (size) => {
    await renderWithProviders(<Button size={size}>Action</Button>);
    const expected = { sm: "h-9", md: "h-11", lg: "h-12", dense: "h-8" }[size];
    expect(screen.getByRole("button", { name: "Action" })).toHaveClass(expected);
  });

  it("le lien n'a ni hauteur ni marge intérieure de bouton", () => {
    const classes = buttonVariants({ variant: "link", size: "md" });
    expect(classes).toContain("h-auto");
    expect(classes).toContain("px-0");
    expect(classes).not.toMatch(/(^|\s)h-11(\s|$)/);
  });

  it("bouton icône : nommé par aria-label, icône masquée", async () => {
    await renderWithProviders(
      <Button size="icon" variant="ghost" aria-label="Ajouter un produit">
        <Plus aria-hidden="true" />
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Ajouter un produit" });
    expect(button).toHaveClass("size-11");
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("affiche les icônes de début et de fin autour du libellé", async () => {
    await renderWithProviders(
      <Button
        icon={<Plus aria-hidden="true" data-testid="debut" />}
        iconEnd={<ArrowRight aria-hidden="true" data-testid="fin" />}
      >
        Continuer
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Continuer" });
    expect(within(button).getByTestId("debut")).toBeInTheDocument();
    expect(within(button).getByTestId("fin")).toBeInTheDocument();
  });

  it("fusionne les classes du composant appelant (cn)", async () => {
    await renderWithProviders(<Button className="w-full px-8">Payer</Button>);
    const button = screen.getByRole("button", { name: "Payer" });
    expect(button).toHaveClass("w-full", "px-8");
    expect(button).not.toHaveClass("px-4");
  });
});

describe("Button : clavier et focus", () => {
  it("Tab donne le focus (anneau visible) ; Entrée et Espace déclenchent l'action", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    await renderWithProviders(<Button onClick={onClick}>Valider</Button>);
    const button = screen.getByRole("button", { name: "Valider" });

    await user.tab();
    expect(button).toHaveFocus();
    expect(button).toHaveClass("focus-visible:outline-2", "focus-visible:outline-ring");

    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("désactivé : ni focus au clavier ni action", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    await renderWithProviders(
      <>
        <Button disabled onClick={onClick}>
          Indisponible
        </Button>
        <Button>Suivant</Button>
      </>,
    );
    const disabled = screen.getByRole("button", { name: "Indisponible" });
    expect(disabled).toBeDisabled();
    await user.tab();
    expect(screen.getByRole("button", { name: "Suivant" })).toHaveFocus();
    await user.click(disabled);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Button : chargement (10 §4)", () => {
  it("garde son nom et son focus, annonce l'attente, ignore les clics", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    await renderWithProviders(
      <Button loading onClick={onClick}>
        Enregistrer
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Enregistrer" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toBeEnabled();

    await user.tab();
    expect(button).toHaveFocus();
    await user.click(button);
    await user.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
    // L'indicateur est visuel : rien d'autre n'est annoncé que l'état « occupé ».
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("n'envoie pas le formulaire pendant le chargement", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    await renderWithProviders(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <Button type="submit" loading>
          Envoyer
        </Button>
      </form>,
    );
    await user.click(screen.getByRole("button", { name: "Envoyer" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("réserve la place de l'indicateur dès le départ : largeur fixe (sans icône)", async () => {
    const { rerender } = await renderWithProviders(<Button loading={false}>Payer</Button>);
    // Deux calques superposés, dont un seul visible ; le calque masqué n'est pas lu.
    const layers = () =>
      screen.getByRole("button", { name: "Payer" }).querySelectorAll(":scope > span > span");
    const [idle, busy] = layers();
    expect(busy).toHaveClass("invisible");
    expect(busy).toHaveAttribute("aria-hidden", "true");
    expect(idle).not.toHaveClass("invisible");
    expect(busy?.querySelector("svg")).toBeInTheDocument();

    rerender(<Button loading>Payer</Button>);
    expect(screen.getByRole("button", { name: "Payer" })).toHaveAttribute("aria-busy", "true");
    const [idleAfter, busyAfter] = layers();
    expect(idleAfter).toHaveClass("invisible");
    expect(idleAfter).toHaveAttribute("aria-hidden", "true");
    expect(busyAfter).not.toHaveClass("invisible");
  });

  it("l'indicateur remplace l'icône de début (même place)", async () => {
    await renderWithProviders(
      <Button loading icon={<Plus aria-hidden="true" data-testid="icone" />}>
        Ajouter
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Ajouter" });
    expect(within(button).queryByTestId("icone")).not.toBeInTheDocument();
    expect(button.querySelectorAll("svg")).toHaveLength(1);
    expect(button.querySelector("svg")).toHaveClass("animate-spin");
  });

  it("transmet le clic quand le chargement est terminé", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    await renderWithProviders(
      <Button loading={false} onClick={onClick}>
        Payer
      </Button>,
    );
    await user.click(screen.getByRole("button", { name: "Payer" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Button : arabe, thèmes et accessibilité", () => {
  it("en arabe, la page est de droite à gauche et l'icône directionnelle est retournée", async () => {
    await renderWithProviders(
      <Button iconEnd={<ArrowRight aria-hidden="true" className={DIRECTIONAL_ICON} />}>
        التالي
      </Button>,
      { lang: "ar" },
    );
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    const button = screen.getByRole("button", { name: "التالي" });
    expect(button.querySelector("svg")).toHaveClass("rtl:-scale-x-100");
  });

  for (const [lang, theme] of [
    ["fr", "light"],
    ["ar", "dark"],
  ] as const) {
    it(`aucune violation axe grave (${lang}, ${theme})`, async () => {
      const { container } = await renderWithProviders(
        <div>
          {VARIANTS.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
          <Button loading>busy</Button>
          <Button disabled>off</Button>
          <Button size="icon" aria-label="plus">
            <Plus aria-hidden="true" />
          </Button>
        </div>,
        { lang, theme },
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  }
});
