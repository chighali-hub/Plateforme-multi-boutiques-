import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { LanguageSwitch } from "./LanguageSwitch";

describe("LanguageSwitch", () => {
  it("propose l'arabe, nommé dans sa langue (attribut lang)", async () => {
    await renderWithProviders(<LanguageSwitch />);
    const button = screen.getByRole("button", { name: "العربية" });
    expect(button).toHaveAttribute("lang", "ar");
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("au clic : arabe, de droite à gauche, mémorisé ; puis retour au français", async () => {
    const user = userEvent.setup();
    await renderWithProviders(<LanguageSwitch />);
    await user.click(screen.getByRole("button", { name: "العربية" }));
    expect(document.documentElement).toHaveAttribute("lang", "ar");
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(window.localStorage.getItem("pmb:lang")).toBe("ar");

    const back = screen.getByRole("button", { name: "Français" });
    expect(back).toHaveAttribute("lang", "fr");
    await user.click(back);
    expect(document.documentElement).toHaveAttribute("dir", "ltr");
    expect(window.localStorage.getItem("pmb:lang")).toBe("fr");
  });

  it("au clavier : Tab puis Entrée, le focus reste sur le bouton", async () => {
    const user = userEvent.setup();
    await renderWithProviders(<LanguageSwitch />);
    await user.tab();
    expect(screen.getByRole("button", { name: "العربية" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(document.documentElement).toHaveAttribute("lang", "ar");
    expect(screen.getByRole("button", { name: "Français" })).toHaveFocus();
  });

  it("aucune violation axe grave (FR clair, AR sombre)", async () => {
    for (const [lang, theme] of [
      ["fr", "light"],
      ["ar", "dark"],
    ] as const) {
      const { container, unmount } = await renderWithProviders(<LanguageSwitch />, { lang, theme });
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
