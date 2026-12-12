import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { WhatsAppButton } from "./WhatsAppButton";

describe("WhatsAppButton", () => {
  it("construit le lien comme le backend : 222 + numéro, texte encodé", async () => {
    await renderWithProviders(
      <WhatsAppButton
        phone="+222 36 12 34 56"
        text="Bonjour, commande CMD-2026-000042 (2 articles) !"
      />,
    );
    const link = screen.getByRole("link", { name: "WhatsApp (s'ouvre dans un nouvel onglet)" });
    expect(link).toHaveAttribute(
      "href",
      "https://wa.me/22236123456?text=Bonjour%2C%20commande%20CMD-2026-000042%20%282%20articles%29%20%21",
    );
  });

  it("lien externe protégé (08 §5) : nouvel onglet, noopener noreferrer", async () => {
    await renderWithProviders(<WhatsAppButton phone="36123456" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "https://wa.me/22236123456");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("lien de l'API (whatsapp_url) utilisé tel quel, texte du bouton personnalisé", async () => {
    await renderWithProviders(
      <WhatsAppButton href="https://wa.me/22222334455?text=Recharge" variant="secondary">
        Recharger
      </WhatsAppButton>,
    );
    expect(screen.getByRole("link", { name: /^Recharger/ })).toHaveAttribute(
      "href",
      "https://wa.me/22222334455?text=Recharge",
    );
  });

  it.each([
    ["lien vide de l'API", { href: "" }],
    ["autre site", { href: "https://site.mr/wa.me/222" }],
    ["javascript:", { href: "javascript:alert(1)" }],
    ["numéro invalide", { phone: "56123456" }],
  ])("%s : rien n'est affiché", async (_name, props) => {
    const { container } = await renderWithProviders(<WhatsAppButton {...props} />);
    expect(container.querySelector("a")).toBeNull();
  });

  it("en arabe : libellés traduits", async () => {
    await renderWithProviders(<WhatsAppButton phone="36123456" />, { lang: "ar" });
    expect(screen.getByRole("link", { name: "واتساب (يُفتح في علامة تبويب جديدة)" })).toBeVisible();
  });

  it("aucune violation axe grave, clair et sombre", async () => {
    for (const theme of ["light", "dark"] as const) {
      const { container, unmount } = await renderWithProviders(
        <WhatsAppButton phone="36123456" />,
        { theme },
      );
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
