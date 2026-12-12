import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Spinner } from "./Spinner";

describe("Spinner", () => {
  it("annonce « Chargement… » par défaut (role status)", async () => {
    await renderWithProviders(<Spinner />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Chargement…");
    expect(status.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(status.querySelector("svg")).toHaveClass("size-5", "animate-spin");
  });

  it("annonce le texte en arabe", async () => {
    await renderWithProviders(<Spinner />, { lang: "ar" });
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(screen.getByRole("status")).toHaveTextContent("جارٍ التحميل…");
  });

  it("accepte un libellé propre et une taille", async () => {
    await renderWithProviders(
      <Spinner size="lg" label="Envoi du paiement…" className="text-primary" />,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Envoi du paiement…");
    expect(status).toHaveClass("text-primary");
    expect(status.querySelector("svg")).toHaveClass("size-6");
  });

  it("reste immobile si « réduire les animations » est demandé", async () => {
    await renderWithProviders(<Spinner />);
    expect(screen.getByRole("status").querySelector("svg")).toHaveClass(
      "motion-reduce:animate-none",
    );
  });

  it("version décorative : rien n'est annoncé", async () => {
    const { container } = await renderWithProviders(
      <Spinner decorative size="sm" className="text-muted" />,
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("size-4", "text-muted");
  });

  it("aucune violation axe grave", async () => {
    const { container } = await renderWithProviders(
      <div>
        <Spinner />
        <Spinner decorative />
      </div>,
      { theme: "dark" },
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
