import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { changeLanguage } from "@/shared/i18n";
import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Price } from "./Price";

describe("Price", () => {
  it("affiche « 2 500 MRU » en chiffres tabulaires, valeur brute conservée", async () => {
    await renderWithProviders(<Price amount="2500.00" className="font-bold" />);
    const price = screen.getByText("2 500 MRU");
    expect(price.tagName).toBe("DATA");
    expect(price).toHaveAttribute("value", "2500.00");
    expect(price).toHaveAttribute("data-money");
    expect(price).toHaveClass("tabular-nums", "whitespace-nowrap", "font-bold");
  });

  it("en arabe : chiffres latins, « MRU » après le nombre (isolé de gauche à droite)", async () => {
    await renderWithProviders(<Price amount={2500} />, { lang: "ar" });
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    const price = screen.getByText("2.500 MRU");
    expect(price).toHaveAttribute("dir", "ltr");
  });

  it("suit le changement de langue", async () => {
    await renderWithProviders(<Price amount={1234.5} />);
    expect(screen.getByText("1 234,5 MRU")).toBeVisible();
    await act(() => changeLanguage("ar"));
    expect(screen.getByText("1.234,5 MRU")).toBeVisible();
  });

  it("aucune violation axe grave", async () => {
    const { container } = await renderWithProviders(
      <p>
        <Price amount={2500} />
      </p>,
      { lang: "ar", theme: "dark" },
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
