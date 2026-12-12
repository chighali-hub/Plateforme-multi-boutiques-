import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderWithProviders } from "@/test/render";

import { SpaceRoot } from "./SpaceRoot";
import { toast, TOAST_DURATIONS } from "./toast";
import { Toasts } from "./Toasts";

async function renderToasts(lang?: "ar") {
  const rendered = await renderWithProviders(
    <SpaceRoot space="public">
      <Toasts />
    </SpaceRoot>,
    { lang },
  );
  // Zone chargée à la demande : prête quand Sonner a monté sa section.
  await waitFor(() =>
    expect(document.querySelector("[data-sonner-toaster], section")).not.toBeNull(),
  );
  return rendered;
}

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

afterEach(() => {
  vi.useRealTimers();
});

describe("toast", () => {
  it("durées de 10 §5 : 4 s, 4 s, 6 s, erreur jusqu'à fermeture", () => {
    expect(TOAST_DURATIONS).toEqual({
      success: 4000,
      info: 4000,
      warning: 6000,
      error: Number.POSITIVE_INFINITY,
    });
  });

  it("succès : role status, disparaît après 4 s (horloge simulée)", async () => {
    await renderToasts();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    act(() => toast.success("Produit enregistré"));
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Succès : Produit enregistré");
    await advance(3800);
    expect(screen.getByText("Produit enregistré")).toBeInTheDocument();
    await advance(1000);
    await waitFor(() => expect(screen.queryByText("Produit enregistré")).not.toBeInTheDocument());
  });

  it("avertissement : encore là à 5 s, parti après 6 s", async () => {
    await renderToasts();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    act(() =>
      toast.warning("1 produit n'est plus disponible", { description: "Retiré du panier." }),
    );
    expect(await screen.findByText("Retiré du panier.")).toBeInTheDocument();
    await advance(5000);
    expect(screen.getByText("1 produit n'est plus disponible")).toBeInTheDocument();
    await advance(1500);
    await waitFor(() =>
      expect(screen.queryByText("1 produit n'est plus disponible")).not.toBeInTheDocument(),
    );
  });

  it("erreur : role alert, reste jusqu'à fermeture (bouton nommé)", async () => {
    const { container } = await renderToasts();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    act(() => toast.error("Une erreur est survenue, réessayez"));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Erreur : Une erreur est survenue, réessayez");
    await advance(60_000);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    vi.useRealTimers();
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.click(within(alert).getByRole("button", { name: "Fermer la notification" }));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("position bas-fin : à droite en français, à gauche en arabe ; 3 visibles au plus", async () => {
    await renderToasts("ar");
    act(() => {
      toast.info("1");
      toast.info("2");
      toast.info("3");
      toast.info("4");
    });
    await screen.findByText("4");
    const toaster = document.querySelector("[data-sonner-toaster]");
    expect(toaster).toHaveAttribute("data-x-position", "left");
    expect(toaster).toHaveAttribute("dir", "rtl");
    expect(document.querySelectorAll("[data-sonner-toast][data-visible='true']")).toHaveLength(3);
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("معلومة");
  });

  it("une notification demandée avant que la zone soit prête est affichée ensuite", async () => {
    toast.info("En attente");
    await renderToasts();
    expect(await screen.findByText("En attente")).toBeInTheDocument();
    expect(document.querySelector("[data-sonner-toaster]")).toHaveAttribute(
      "data-x-position",
      "right",
    );
  });
});
