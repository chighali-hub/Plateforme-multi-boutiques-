import { QueryClient } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { makeTrackedOrder, makeTrackResponse } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute, renderWithProviders } from "@/test/render";
import { server } from "@/test/server";

import { groupByPhone } from "./api";
import { OrderBell } from "./components/OrderBell";
import { tracking, useTrackingStore } from "./store";

const TRACK = "*/api/v1/public/orders/track/";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

function noRetry() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

describe("magasin de suivi", () => {
  it("ajoute (sans doublon), met le statut à jour et retire", () => {
    tracking.track("R1", "36123456");
    tracking.track("R1", "36123456");
    expect(useTrackingStore.getState().orders).toHaveLength(1);

    tracking.track("R2", "44000000");
    expect(tracking.list().map((order) => order.reference)).toEqual(["R2", "R1"]);

    tracking.setStatus("R1", "CONFIRMED");
    expect(tracking.statusOf("R1")).toBe("CONFIRMED");

    tracking.untrack("R2");
    expect(useTrackingStore.getState().orders.map((order) => order.reference)).toEqual(["R1"]);
  });

  it("regroupe les références par téléphone", () => {
    const groups = groupByPhone([
      { reference: "A", phone: "1", status: null },
      { reference: "B", phone: "1", status: null },
      { reference: "C", phone: "2", status: null },
    ]);
    expect(groups).toEqual([
      { phone: "1", references: ["A", "B"] },
      { phone: "2", references: ["C"] },
    ]);
  });
});

describe("cloche de suivi", () => {
  it("absente sans commande suivie", async () => {
    await renderWithProviders(<OrderBell />, { session: null });
    expect(screen.queryByRole("link", { name: "Suivi de mes commandes" })).toBeNull();
  });

  it("présente avec une pastille quand une commande est suivie", async () => {
    tracking.track("CMD-1", "36123456");
    await renderWithProviders(<OrderBell />, { session: null });
    const link = screen.getByRole("link", { name: "Suivi de mes commandes" });
    expect(link).toHaveAttribute("href", "/mes-commandes");
    expect(link).toHaveTextContent("1");
  });
});

describe("page Mes commandes", () => {
  it("sans commande suivie : état vide", async () => {
    await renderRoute("/mes-commandes", { session: null });
    await screen.findByRole("heading", { level: 1, name: "Aucune commande suivie" });
  });

  it("affiche les commandes suivies avec leur statut ; sans violation axe", async () => {
    server.use(
      http.post(TRACK, () =>
        HttpResponse.json(
          makeTrackResponse([makeTrackedOrder({ reference: "CMD-1", status: "CONFIRMED" })]),
        ),
      ),
    );
    tracking.track("CMD-1", "36123456");
    const { container } = await renderRoute("/mes-commandes", {
      session: null,
      queryClient: noRetry(),
    });

    expect(await screen.findByText("CMD-1")).toBeVisible();
    expect(screen.getByText("Confirmée")).toBeVisible();
    expect(screen.getByRole("link", { name: "Voir la boutique" })).toHaveAttribute(
      "href",
      "/boutiques/aicha-mode",
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("notifie quand le statut d'une commande change", async () => {
    server.use(
      http.post(TRACK, () =>
        HttpResponse.json(
          makeTrackResponse([makeTrackedOrder({ reference: "CMD-1", status: "CONFIRMED" })]),
        ),
      ),
    );
    tracking.track("CMD-1", "36123456");
    tracking.setStatus("CMD-1", "SUBMITTED");
    await renderRoute("/mes-commandes", { session: null, queryClient: noRetry() });

    expect(await screen.findByText(/Commande CMD-1 mise à jour/)).toBeVisible();
  });

  it("« Ne plus suivre » retire la commande et revient à l'état vide", async () => {
    server.use(
      http.post(TRACK, () =>
        HttpResponse.json(
          makeTrackResponse([makeTrackedOrder({ reference: "CMD-1", status: "SUBMITTED" })]),
        ),
      ),
    );
    tracking.track("CMD-1", "36123456");
    const user = userEvent.setup();
    await renderRoute("/mes-commandes", { session: null, queryClient: noRetry() });

    await screen.findByText("CMD-1");
    await user.click(screen.getByRole("button", { name: "Ne plus suivre" }));
    await screen.findByRole("heading", { level: 1, name: "Aucune commande suivie" });
  });
});
