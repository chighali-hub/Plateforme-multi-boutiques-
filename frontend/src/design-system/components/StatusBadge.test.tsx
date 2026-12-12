import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import type { ShopStatus } from "@/shared/lib/status";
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

function ChangingBadge() {
  const [status, setStatus] = useState<ShopStatus>("PENDING");
  const [renders, setRenders] = useState(0);
  return (
    <div data-renders={renders}>
      <StatusBadge kind="shop" status={status} />
      <button type="button" onClick={() => setStatus("ACTIVE")}>
        Activer
      </button>
      <button type="button" onClick={() => setStatus("BLOCKED")}>
        Bloquer
      </button>
      <button type="button" onClick={() => setRenders(renders + 1)}>
        Rafraîchir
      </button>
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
    expect(screen.getByText("ينتهي بعد 3 أيام")).toBeVisible();
  });

  it.each([
    [0, "ينتهي اليوم", "Expire aujourd'hui"],
    [1, "ينتهي بعد يوم واحد", "Expire dans 1 j"],
    [2, "ينتهي بعد يومين", "Expire dans 2 j"],
    [3, "ينتهي بعد 3 أيام", "Expire dans 3 j"],
    [7, "ينتهي بعد 7 أيام", "Expire dans 7 j"],
  ] as const)("boutique qui expire dans %i jour(s) : pluriels arabes", async (days, ar, fr) => {
    const { unmount } = await renderWithProviders(
      <StatusBadge kind="shop" status="ACTIVE" daysLeft={days} />,
      { lang: "ar" },
    );
    expect(screen.getByText(ar)).toBeVisible();
    unmount();
    await renderWithProviders(<StatusBadge kind="shop" status="ACTIVE" daysLeft={days} />, {
      lang: "fr",
    });
    expect(screen.getByText(fr)).toBeVisible();
  });

  it("pulsation après un changement d'état seulement, coupée si les animations sont réduites", async () => {
    const user = userEvent.setup();
    await renderWithProviders(<ChangingBadge />);
    const first = badge("En attente");
    expect(first).not.toHaveAttribute("data-changed");
    expect(first.className).toContain("data-changed:animate-status-pulse");
    expect(first.className).toContain("motion-reduce:animate-none");
    expect(first.className).toContain("in-data-[space=admin]:animate-none");

    await user.click(screen.getByRole("button", { name: "Activer" }));
    const second = badge("Active");
    expect(second).toHaveAttribute("data-changed");
    expect(second).not.toBe(first);

    // Nouveau rendu sans changement d'état : même élément, pas de nouvelle pulsation.
    await user.click(screen.getByRole("button", { name: "Rafraîchir" }));
    expect(badge("Active")).toBe(second);

    // Nouveau changement : l'élément est recréé, l'animation repart.
    await user.click(screen.getByRole("button", { name: "Bloquer" }));
    expect(badge("Bloquée")).toHaveAttribute("data-changed");
    expect(badge("Bloquée")).not.toBe(second);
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
