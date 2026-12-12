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
    expect(bar).toHaveAttribute("aria-valuetext", "Expire dans 29 jours");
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
      "Expire dans 5 jours",
    ],
    [
      "DANGER",
      1,
      "danger",
      "Votre abonnement expire dans quelques jours : rechargez pour rester en ligne.",
      "Expire dans 1 jour",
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
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "ينتهي بعد يومين");
    expect(screen.getByRole("link", { name: /^تجديد/ })).toBeVisible();
  });

  it.each([
    [0, "ينتهي اليوم", "Expire aujourd'hui"],
    [1, "ينتهي بعد يوم واحد", "Expire dans 1 jour"],
    [2, "ينتهي بعد يومين", "Expire dans 2 jours"],
    [3, "ينتهي بعد 3 أيام", "Expire dans 3 jours"],
    [10, "ينتهي بعد 10 أيام", "Expire dans 10 jours"],
    [11, "ينتهي بعد 11 يومًا", "Expire dans 11 jours"],
    // Centaines : forme « other », nom au singulier génitif (مئة يوم).
    [100, "ينتهي بعد 100 يوم", "Expire dans 100 jours"],
    [101, "ينتهي بعد 101 يوم", "Expire dans 101 jours"],
    [102, "ينتهي بعد 102 يوم", "Expire dans 102 jours"],
    [200, "ينتهي بعد 200 يوم", "Expire dans 200 jours"],
    // 365 : forme « many » (65 après la centaine).
    [365, "ينتهي بعد 365 يومًا", "Expire dans 365 jours"],
  ] as const)(
    "%i jour(s) : formes plurielles arabes et françaises, chiffres latins",
    async (days, ar, fr) => {
      const subscription = { ...base, days_left: days };
      const { unmount } = await renderWithProviders(<ExpiryCard subscription={subscription} />, {
        lang: "ar",
      });
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", ar);
      unmount();
      await renderWithProviders(<ExpiryCard subscription={subscription} />, { lang: "fr" });
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", fr);
    },
  );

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
