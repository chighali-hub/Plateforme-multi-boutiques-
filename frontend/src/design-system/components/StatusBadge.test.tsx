import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { SpaceRoot } from "./SpaceRoot";
import { StatusBadge } from "./StatusBadge";

function badge(text: string): HTMLElement {
  const element = screen.getByText(text).closest("[data-status]");
  if (!(element instanceof HTMLElement)) throw new Error(`Badge « ${text} » introuvable`);
  return element;
}

function AllBadges() {
  return (
    <div>
      <StatusBadge kind="order" status="SUBMITTED" />
      <StatusBadge kind="order" status="CONFIRMED" />
      <StatusBadge kind="order" status="DELIVERED" />
      <StatusBadge kind="order" status="REJECTED" />
      <StatusBadge kind="shop" status="ONBOARDING" />
      <StatusBadge kind="shop" status="PENDING" />
      <StatusBadge kind="shop" status="ACTIVE" />
      <StatusBadge kind="shop" status="ACTIVE" daysLeft={3} />
      <StatusBadge kind="shop" status="EXPIRED" />
      <StatusBadge kind="shop" status="BLOCKED" />
      <StatusBadge kind="product" status="DRAFT" />
      <StatusBadge kind="product" status="PUBLISHED" />
      <StatusBadge kind="product" status="UNAVAILABLE" />
    </div>
  );
}

describe("StatusBadge", () => {
  it("libellé toujours visible, icône décorative (la couleur n'est jamais seule)", async () => {
    await renderWithProviders(<AllBadges />);
    for (const label of ["Nouvelle", "Confirmée", "Livrée", "Refusée", "Inscription en cours"]) {
      expect(screen.getByText(label)).toBeVisible();
    }
    expect(screen.getByText("Expire dans 3 j")).toBeVisible();
    expect(screen.getByText("Indisponible")).toBeVisible();
    for (const icon of document.querySelectorAll("svg")) {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("tonalités de 09 §2.6 dans Oasis", async () => {
    await renderWithProviders(<AllBadges />);
    expect(badge("Livrée")).toHaveAttribute("data-tone", "success-solid");
    expect(badge("Livrée").className).toContain("bg-success");
    expect(badge("Expirée")).toHaveAttribute("data-tone", "danger-outline");
    expect(badge("Expirée").className).toContain("border-danger");
    expect(badge("Bloquée")).toHaveAttribute("data-tone", "neutral-solid");
    expect(badge("Confirmée")).toHaveAttribute("data-tone", "primary");
    expect(badge("Expire dans 3 j")).toHaveAttribute("data-tone", "warning");
  });

  it("tonalités de 09 §16 dans le Registre : expirée neutre, bloquée en danger", async () => {
    await renderWithProviders(
      <SpaceRoot space="admin">
        <AllBadges />
      </SpaceRoot>,
    );
    expect(badge("Expirée").className).toContain("in-data-[space=admin]:bg-neutral-soft");
    expect(badge("Bloquée").className).toContain("in-data-[space=admin]:bg-danger-soft");
    expect(badge("Active").className).toContain("in-data-[space=admin]:rounded-md");
  });

  it("libellés arabes du dictionnaire (09 §16)", async () => {
    await renderWithProviders(<AllBadges />, { lang: "ar" });
    for (const label of ["قيد المراجعة", "نشط", "منتهي", "محظور", "منشور", "مسودة", "غير متوفر"]) {
      expect(screen.getByText(label)).toBeVisible();
    }
    expect(screen.getByText("الأيام المتبقية: 3")).toBeVisible();
  });

  it("aucune violation axe grave, clair et sombre, Oasis et Registre", async () => {
    for (const theme of ["light", "dark"] as const) {
      for (const space of ["public", "admin"] as const) {
        const { container, unmount } = await renderWithProviders(
          <SpaceRoot space={space}>
            <AllBadges />
          </SpaceRoot>,
          { theme },
        );
        expect(await axe(container)).toHaveNoViolations();
        unmount();
      }
    }
  });
});
