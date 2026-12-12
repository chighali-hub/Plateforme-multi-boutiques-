import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { SpaceRoot } from "./SpaceRoot";
import { COUNT_UP_MS, StatCard } from "./StatCard";

/** Texte visible (animé) du chiffre. */
function shownValue(container: HTMLElement): string {
  return container.querySelector("p > span[aria-hidden]")?.textContent ?? "";
}

afterEach(() => {
  vi.useRealTimers();
});

describe("StatCard", () => {
  it("libellé, valeur finale lue, variation positive et courbe décorative", async () => {
    const { container } = await renderWithProviders(
      <StatCard
        label="Revenu du mois"
        value={125000}
        format="money"
        previous={98000}
        trend={[0, 6000, 4000, 9000]}
      />,
    );
    expect(screen.getByText("Revenu du mois")).toBeVisible();
    // Valeur finale pour les lecteurs d'écran, sans attendre l'animation.
    expect(screen.getByText("125 000 MRU", { selector: ".sr-only" })).toBeInTheDocument();
    const variation = container.querySelector("[data-trend]");
    expect(variation).toHaveAttribute("data-trend", "up");
    expect(variation).toHaveTextContent("+28 % par rapport au mois précédent");
    expect(variation?.className).toContain("text-success");
    expect(container.querySelector("svg polyline")?.closest("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("variation négative en danger ; pas de variation si le mois précédent vaut 0", async () => {
    const { container, unmount } = await renderWithProviders(
      <StatCard label="Commandes" value={5} previous={10} />,
    );
    expect(container.querySelector("[data-trend]")).toHaveAttribute("data-trend", "down");
    expect(container.querySelector("[data-trend]")).toHaveTextContent("-50 %");
    unmount();
    const second = await renderWithProviders(<StatCard label="Commandes" value={5} previous={0} />);
    expect(second.container.querySelector("[data-trend]")).toBeNull();
  });

  it("le chiffre monte de 0 à sa valeur en 600 ms (09 §7.3)", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const { container } = await renderWithProviders(<StatCard label="Produits" value={280} />);
    await act(() => vi.advanceTimersByTimeAsync(COUNT_UP_MS / 4));
    const early = Number(shownValue(container).replace(/\D/g, ""));
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(280);
    await act(() => vi.advanceTimersByTimeAsync(COUNT_UP_MS));
    expect(shownValue(container)).toBe("280");
  });

  it("aucune animation avec « réduire les animations » ni dans l'admin", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    vi.mocked(window.matchMedia).mockImplementation(
      (query: string) => ({ matches: query.includes("reduced-motion") }) as MediaQueryList,
    );
    const reduced = await renderWithProviders(<StatCard label="Produits" value={280} />);
    await act(() => vi.advanceTimersByTimeAsync(16));
    expect(shownValue(reduced.container)).toBe("280");
    reduced.unmount();
    vi.mocked(window.matchMedia).mockReturnValue({ matches: false } as MediaQueryList);
    const admin = await renderWithProviders(
      <SpaceRoot space="admin">
        <StatCard label="En attente" value={4} warnWhenPositive />
      </SpaceRoot>,
    );
    await act(() => vi.advanceTimersByTimeAsync(16));
    expect(shownValue(admin.container)).toBe("4");
    // Avertissement : le chiffre « En attente » passe en warning au-dessus de 0 (09 §20).
    expect(admin.container.querySelector("p.tabular-nums")?.className).toContain("text-warning");
  });

  it("carte entière cliquable vers la liste filtrée", async () => {
    const { router } = await renderWithProviders(
      <StatCard label="En attente" value={0} to="/espace-admin/boutiques?state=PENDING" />,
    );
    const link = screen.getByRole("link", { name: /En attente/ });
    expect(link.querySelector("p.tabular-nums")?.className).toContain("text-text");
    await userEvent.setup().click(link);
    expect(router.state.location.search).toBe("?state=PENDING");
  });

  it("en arabe : chiffres latins", async () => {
    await renderWithProviders(<StatCard label="الإيرادات" value={1250} previous={1000} />, {
      lang: "ar",
    });
    expect(screen.getByText(/1.250/, { selector: ".sr-only" })).toBeInTheDocument();
    expect(screen.getByText("مقارنة بالشهر السابق")).toBeVisible();
  });

  it("aucune violation axe grave, clair et sombre, Oasis et Registre", async () => {
    for (const theme of ["light", "dark"] as const) {
      for (const space of ["shop", "admin"] as const) {
        const { container, unmount } = await renderWithProviders(
          <SpaceRoot space={space}>
            <StatCard
              label="Revenu"
              value={125000}
              format="money"
              previous={98000}
              trend={[1, 3, 2]}
            />
            <StatCard label="En attente" value={3} to="/x" warnWhenPositive />
          </SpaceRoot>,
          { theme },
        );
        expect(await axe(container)).toHaveNoViolations();
        unmount();
      }
    }
  });
});
