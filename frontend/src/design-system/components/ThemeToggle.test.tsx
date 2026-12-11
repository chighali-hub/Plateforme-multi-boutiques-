import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { ThemeToggle } from "./ThemeToggle";

async function renderToggle(options: Parameters<typeof renderWithProviders>[1] = {}) {
  const rendered = await renderWithProviders(<ThemeToggle />, options);
  const group = screen.getByRole("group", { name: options.lang === "ar" ? "المظهر" : "Thème" });
  return { ...rendered, group: within(group) };
}

describe("ThemeToggle", () => {
  it("trois choix nommés, « Système » coché par défaut, infobulle au survol", async () => {
    const { group } = await renderToggle();
    const radios = group.getAllByRole("radio");
    expect(radios.map((radio) => radio.closest("label")?.textContent)).toEqual([
      "Système",
      "Clair",
      "Sombre",
    ]);
    expect(group.getByRole("radio", { name: "Système" })).toBeChecked();
    expect(group.getByRole("radio", { name: "Sombre" }).closest("label")).toHaveAttribute(
      "title",
      "Sombre",
    );
  });

  it("reprend le choix mémorisé", async () => {
    window.localStorage.setItem("pmb:theme", "dark");
    const { group } = await renderToggle();
    expect(group.getByRole("radio", { name: "Sombre" })).toBeChecked();
  });

  it("au clic : applique et mémorise le thème ; « Système » efface le choix", async () => {
    const user = userEvent.setup();
    const { group } = await renderToggle();
    await user.click(group.getByRole("radio", { name: "Sombre" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem("pmb:theme")).toBe("dark");
    expect(group.getByRole("radio", { name: "Sombre" })).toBeChecked();

    await user.click(group.getByRole("radio", { name: "Clair" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(window.localStorage.getItem("pmb:theme")).toBe("light");

    await user.click(group.getByRole("radio", { name: "Système" }));
    expect(window.localStorage.getItem("pmb:theme")).toBeNull();
  });

  it("au clavier : Tab entre dans le groupe, les flèches changent de thème", async () => {
    const user = userEvent.setup();
    const { group } = await renderToggle();
    await user.tab();
    const system = group.getByRole("radio", { name: "Système" });
    expect(system).toHaveFocus();
    expect(system.closest("label")).toHaveClass("has-focus-visible:outline-2");

    await user.keyboard("{ArrowRight}");
    expect(group.getByRole("radio", { name: "Clair" })).toBeChecked();
    await user.keyboard("{ArrowRight}");
    expect(group.getByRole("radio", { name: "Sombre" })).toBeChecked();
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("préférence « système » : suit un changement du réglage de l'appareil", async () => {
    const listeners: (() => void)[] = [];
    let prefersDark = false;
    const original = vi.mocked(window.matchMedia).getMockImplementation();
    onTestFinished(() => {
      if (original) vi.mocked(window.matchMedia).mockImplementation(original);
    });
    vi.mocked(window.matchMedia).mockImplementation(
      (query: string) =>
        ({
          matches: query === "(prefers-color-scheme: dark)" && prefersDark,
          addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );
    await renderToggle();
    expect(listeners).toHaveLength(1);
    prefersDark = true;
    listeners[0]?.();
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("en arabe : libellés traduits, page de droite à gauche", async () => {
    const { group } = await renderToggle({ lang: "ar" });
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(group.getByRole("radio", { name: "داكن" })).toBeInTheDocument();
    expect(group.getByRole("radio", { name: "النظام" })).toBeChecked();
  });

  it("aucune violation axe grave (FR clair, AR sombre)", async () => {
    for (const [lang, theme] of [
      ["fr", "light"],
      ["ar", "dark"],
    ] as const) {
      const { container, unmount } = await renderToggle({ lang, theme });
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
