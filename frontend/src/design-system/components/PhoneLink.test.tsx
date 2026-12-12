import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { PhoneLink } from "./PhoneLink";

describe("PhoneLink", () => {
  it("lien tel: international, numéro par paires, nom accessible", async () => {
    await renderWithProviders(<PhoneLink phone="+222 36.12.34.56" />);
    const link = screen.getByRole("link", { name: "Appeler le 36 12 34 56" });
    expect(link).toHaveAttribute("href", "tel:+22236123456");
    expect(link).toHaveTextContent("36 12 34 56");
    expect(link.querySelector("[dir=ltr]")).toHaveTextContent("36 12 34 56");
  });

  it("sans icône, et en arabe : chiffres convertis, numéro de gauche à droite", async () => {
    await renderWithProviders(<PhoneLink phone="٣٦١٢٣٤٥٦" icon={false} />, { lang: "ar" });
    const link = screen.getByRole("link", { name: "الاتصال بالرقم 36 12 34 56" });
    expect(link).toHaveAttribute("href", "tel:+22236123456");
    expect(link.querySelector("svg")).toBeNull();
  });

  it("numéro invalide : affiché tel quel, sans lien", async () => {
    await renderWithProviders(<PhoneLink phone="12" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("12")).toBeVisible();
  });

  it("aucune violation axe grave, clair et sombre", async () => {
    for (const theme of ["light", "dark"] as const) {
      const { container, unmount } = await renderWithProviders(<PhoneLink phone="36123456" />, {
        theme,
      });
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
