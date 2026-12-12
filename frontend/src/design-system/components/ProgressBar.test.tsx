import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { changeLanguage } from "@/shared/i18n";
import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { ProgressBar } from "./ProgressBar";

describe("ProgressBar", () => {
  it("barre native nommée par son libellé, avec le pourcentage", async () => {
    await renderWithProviders(<ProgressBar label="Envoi de l'image" value={40} />);
    const bar = screen.getByRole("progressbar", { name: "Envoi de l'image" });
    expect(bar).toHaveAttribute("value", "40");
    expect(bar).toHaveAttribute("max", "100");
    expect(screen.getByText("40 %")).toBeVisible();
  });

  it("borne la valeur entre 0 et max", async () => {
    await renderWithProviders(
      <>
        <ProgressBar label="Trop" value={180} max={120} />
        <ProgressBar label="Négatif" value={-5} />
      </>,
    );
    expect(screen.getByRole("progressbar", { name: "Trop" })).toHaveAttribute("value", "120");
    expect(screen.getByText("100 %")).toBeVisible();
    expect(screen.getByRole("progressbar", { name: "Négatif" })).toHaveAttribute("value", "0");
  });

  it("affiche et annonce un texte d'avancement propre (« 48 / 120 Mo »)", async () => {
    await renderWithProviders(
      <ProgressBar label="Import" value={48} max={120} valueText="48 / 120 Mo" />,
    );
    const bar = screen.getByRole("progressbar", { name: "Import" });
    expect(bar).toHaveAttribute("aria-valuetext", "48 / 120 Mo");
    expect(screen.getByText("48 / 120 Mo")).toBeVisible();
    expect(screen.queryByText("40 %")).not.toBeInTheDocument();
  });

  it("progression indéterminée : pas de valeur, segment animé masqué", async () => {
    const { container } = await renderWithProviders(<ProgressBar label="Mise à jour" hideLabel />);
    const bar = screen.getByRole("progressbar", { name: "Mise à jour" });
    expect(bar).not.toHaveAttribute("value");
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
    expect(screen.getByText("Mise à jour").parentElement).toHaveClass("sr-only");
    const segment = container.querySelector(".animate-progress-indeterminate");
    expect(segment?.closest("[aria-hidden='true']")).toHaveClass("rtl:-scale-x-100");
    expect(segment).toHaveClass("motion-reduce:animate-none");
  });

  it("en arabe : chiffres latins, et suit le changement de langue", async () => {
    await renderWithProviders(<ProgressBar label="رفع" value={46} />, { lang: "ar" });
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(screen.getByText("46‎%‎")).toBeVisible();
    await act(() => changeLanguage("fr"));
    expect(screen.getByText("46 %")).toBeVisible();
  });

  it("ton du remplissage : primary par défaut, ou celui d'un état", async () => {
    await renderWithProviders(
      <div>
        <ProgressBar label="Envoi" value={10} />
        <ProgressBar label="Temps restant" value={2} max={30} tone="danger" />
      </div>,
    );
    expect(screen.getByRole("progressbar", { name: "Envoi" })).toHaveAttribute(
      "data-tone",
      "primary",
    );
    const remaining = screen.getByRole("progressbar", { name: "Temps restant" });
    expect(remaining).toHaveAttribute("data-tone", "danger");
    expect(remaining.className).toContain("bg-danger");
  });

  it("aucune violation axe grave (déterminée, indéterminée, clair et sombre)", async () => {
    for (const theme of ["light", "dark"] as const) {
      const { container, unmount } = await renderWithProviders(
        <div>
          <ProgressBar label="Envoi" value={10} />
          <ProgressBar label="Rechargement" hideLabel />
        </div>,
        { theme },
      );
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
