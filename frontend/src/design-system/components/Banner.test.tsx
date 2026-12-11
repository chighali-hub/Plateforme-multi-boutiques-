import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Banner } from "./Banner";
import { Button } from "./Button";

describe("Banner", () => {
  it("quatre tonalités : icône et texte, fond de la tonalité, animation d'apparition", async () => {
    const { container } = await renderWithProviders(
      <>
        <Banner tone="info" title="En cours de vérification" />
        <Banner tone="success" title="Boutique en ligne" />
        <Banner
          tone="warning"
          title="Expire dans 5 jours"
          action={<Button size="sm">Recharger</Button>}
        >
          Rechargez votre compte.
        </Banner>
        <Banner tone="danger" title="Boutique refusée" />
      </>,
    );
    for (const [title, bg] of [
      ["En cours de vérification", "bg-neutral-soft"],
      ["Boutique en ligne", "bg-success-soft"],
      ["Expire dans 5 jours", "bg-warning-soft"],
      ["Boutique refusée", "bg-danger-soft"],
    ] as const) {
      const banner = screen.getByText(title).closest("[data-tone]");
      expect(banner).toHaveClass(bg, "animate-banner-in");
      expect(banner?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      expect(banner).not.toHaveAttribute("role");
    }
    expect(screen.getByRole("button", { name: "Recharger" })).toBeInTheDocument();
    expect(screen.getByText("Rechargez votre compte.")).toBeInTheDocument();
    // Non fermable : 09 ne le prévoit pas.
    expect(screen.queryByRole("button", { name: /fermer/i })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("annoncé s'il apparaît pendant la visite : status, ou alert en danger ; en arabe", async () => {
    await renderWithProviders(
      <>
        <Banner tone="warning" title="ينتهي اشتراكك" announce />
        <Banner tone="danger" title="تم رفض متجرك" announce />
      </>,
      { lang: "ar" },
    );
    expect(screen.getByRole("status")).toHaveTextContent("ينتهي اشتراكك");
    expect(screen.getByRole("alert")).toHaveTextContent("تم رفض متجرك");
  });
});
