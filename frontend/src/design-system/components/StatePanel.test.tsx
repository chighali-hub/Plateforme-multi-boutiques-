import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { SpaceRoot } from "./SpaceRoot";
import { StatePanel } from "./StatePanel";

const Illustration = () => <svg data-illustration viewBox="0 0 200 160" />;

describe("StatePanel", () => {
  it("section nommée par son titre, texte et actions", async () => {
    await renderWithProviders(
      <StatePanel title="Aucune commande" description="Partagez votre lien.">
        <button type="button">Partager</button>
      </StatePanel>,
    );
    const region = screen.getByRole("region", { name: "Aucune commande" });
    expect(screen.getByRole("heading", { level: 2, name: "Aucune commande" })).toBeInTheDocument();
    expect(region).toHaveTextContent("Partagez votre lien.");
    expect(screen.getByRole("button", { name: "Partager" })).toBeInTheDocument();
  });

  it.each([1, 2, 3] as const)("titre de niveau %i", async (level) => {
    await renderWithProviders(<StatePanel title="Titre" headingLevel={level} />);
    expect(screen.getByRole("heading", { level, name: "Titre" })).toBeInTheDocument();
  });

  it("sans illustration : aucun emplacement vide, rendu complet", async () => {
    const { container } = await renderWithProviders(<StatePanel title="Titre" />);
    expect(container.querySelector("[aria-hidden='true']")).toBeNull();
    expect(screen.queryByRole("paragraph")).toBeNull();
  });

  it("illustration décorative : 160 × 128 puis 200 × 160, fondu avec montée, coupé si mouvements réduits", async () => {
    const { container } = await renderWithProviders(
      <StatePanel title="Titre" illustration={<Illustration />} visual={<span>visuel</span>} />,
    );
    const slot = container.querySelector("[data-illustration]")?.parentElement;
    expect(slot).toHaveAttribute("aria-hidden", "true");
    expect(slot).toHaveClass(
      "h-32",
      "w-40",
      "md:h-40",
      "md:w-50",
      "motion-safe:animate-illustration-in",
    );
    // L'illustration remplace le visuel par défaut.
    expect(screen.queryByText("visuel")).not.toBeInTheDocument();
  });

  it("Registre : 96 × 80, aucune animation, accents en gris et sans remplissage", async () => {
    const { container } = await renderWithProviders(
      <SpaceRoot space="admin">
        <StatePanel title="Aucune boutique" illustration={<Illustration />} />
      </SpaceRoot>,
    );
    const slot = container.querySelector("[data-illustration]")?.parentElement;
    expect(slot?.closest("[data-space]")).toHaveAttribute("data-space", "admin");
    expect(slot).toHaveClass(
      "in-data-[space=admin]:h-20",
      "in-data-[space=admin]:w-24",
      // La taille du Registre l'emporte aussi sur ordinateur (`md:`).
      "in-data-[space=admin]:md:h-20",
      "in-data-[space=admin]:md:w-24",
      "in-data-[space=admin]:animate-none",
      "in-data-[space=admin]:[&_*]:animate-none",
      "in-data-[space=admin]:[--surface-sunken:transparent]",
      "in-data-[space=admin]:[--primary:var(--text-muted)]",
      "in-data-[space=admin]:[--primary-soft:transparent]",
    );
  });

  it("annonce facultative : status ou alert", async () => {
    await renderWithProviders(
      <>
        <StatePanel title="Envoyé" role="status" />
        <StatePanel title="Échec" role="alert" />
      </>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Envoyé");
    expect(screen.getByRole("alert")).toHaveTextContent("Échec");
  });

  it("aucune violation axe grave", async () => {
    const { container } = await renderWithProviders(
      <StatePanel title="Titre" description="Texte" illustration={<Illustration />}>
        <button type="button">Action</button>
      </StatePanel>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
