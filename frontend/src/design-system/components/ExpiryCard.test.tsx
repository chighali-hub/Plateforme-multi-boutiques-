import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { ExpiryCard, type Subscription } from "./ExpiryCard";

const base: Subscription = {
  expires_at: "2026-12-20T15:40:00+00:00",
  days_left: 29,
  level: "OK",
  whatsapp_url: "https://wa.me/22222334455?text=Recharge%20Aicha%20Mode",
};

function card(): HTMLElement {
  return screen.getByRole("region", { name: "Mon abonnement" });
}

describe("ExpiryCard", () => {
  it("date en grand, jours restants, barre et bouton « Recharger » vers WhatsApp", async () => {
    await renderWithProviders(<ExpiryCard subscription={base} />);
    expect(card()).toHaveAttribute("data-level", "OK");
    expect(within(card()).getByText("20 décembre 2026")).toBeVisible();
    const bar = within(card()).getByRole("progressbar", { name: "Temps restant" });
    expect(bar).toHaveAttribute("value", "29");
    expect(bar).toHaveAttribute("max", "30");
    expect(bar).toHaveAttribute("aria-valuetext", "29 jours restants");
    expect(bar).toHaveAttribute("data-tone", "success");
    expect(within(card()).getByText("Votre boutique est en ligne.")).toBeVisible();
    const recharge = within(card()).getByRole("link", { name: /^Recharger/ });
    expect(recharge).toHaveAttribute("href", base.whatsapp_url);
    expect(recharge).toHaveAttribute("rel", "noopener noreferrer");
  });

  it.each([
    [
      "WARNING",
      5,
      "warning",
      "Votre abonnement expire bientôt : pensez à recharger.",
      "5 jours restants",
    ],
    [
      "DANGER",
      1,
      "danger",
      "Votre abonnement expire dans quelques jours : rechargez pour rester en ligne.",
      "1 jour restant",
    ],
  ] as const)("niveau %s : ton, texte et pluriel", async (level, days, tone, text, valueText) => {
    await renderWithProviders(<ExpiryCard subscription={{ ...base, level, days_left: days }} />);
    expect(card()).toHaveAttribute("data-level", level);
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-tone", tone);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", valueText);
    expect(screen.getByText(text).className).toContain(`text-${tone}`);
  });

  it("barre plafonnée à 30 jours ; sans date d'expiration : texte, pas de barre", async () => {
    const { unmount } = await renderWithProviders(
      <ExpiryCard subscription={{ ...base, days_left: 400 }} />,
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "30");
    unmount();
    await renderWithProviders(
      <ExpiryCard subscription={{ ...base, expires_at: null, days_left: 0 }} />,
    );
    expect(screen.getByText("Pas de date d'expiration")).toBeVisible();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("numéro de recharge absent (whatsapp_url vide) : phrase à la place du bouton", async () => {
    await renderWithProviders(<ExpiryCard subscription={{ ...base, whatsapp_url: "" }} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText(/numéro de recharge n'est pas encore renseigné/)).toBeVisible();
  });

  it("en arabe : textes, pluriel et date", async () => {
    await renderWithProviders(
      <ExpiryCard subscription={{ ...base, level: "WARNING", days_left: 2 }} />,
      { lang: "ar" },
    );
    expect(screen.getByRole("region", { name: "اشتراكي" })).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "يومان متبقيان");
    expect(screen.getByRole("link", { name: /^تجديد/ })).toBeVisible();
  });

  it("aucune violation axe grave, clair et sombre, trois niveaux", async () => {
    for (const theme of ["light", "dark"] as const) {
      for (const level of ["OK", "WARNING", "DANGER"] as const) {
        const { container, unmount } = await renderWithProviders(
          <ExpiryCard subscription={{ ...base, level }} />,
          { theme },
        );
        expect(await axe(container)).toHaveNoViolations();
        unmount();
      }
    }
  });
});
