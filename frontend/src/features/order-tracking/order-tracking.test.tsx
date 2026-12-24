import { QueryClient } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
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

  it("premier statut connu : rien de nouveau ; changement suivant : non vu jusqu'à la lecture", () => {
    tracking.track("R1", "36123456");
    tracking.setStatus("R1", "SUBMITTED");
    expect(tracking.list()[0]?.unseen).toBeFalsy();
    tracking.setStatus("R1", "DELIVERED");
    expect(tracking.list()[0]?.unseen).toBe(true);
    tracking.markAllSeen();
    expect(tracking.list()[0]?.unseen).toBe(false);
  });

  it("découpe en appels de 20 références au plus (limite de l'API)", () => {
    const refs = Array.from({ length: 25 }, (_, index) => ({
      reference: `CMD-${index}`,
      phone: "36123456",
      status: null,
    }));
    const groups = groupByPhone(refs);
    expect(groups.map((group) => group.references.length)).toEqual([20, 5]);
    expect(groups.every((group) => group.phone === "36123456")).toBe(true);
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

  it("présente sans pastille quand une commande est suivie sans changement", async () => {
    tracking.track("CMD-1", "36123456");
    await renderWithProviders(<OrderBell />, { session: null });
    const link = screen.getByRole("link", { name: "Suivi de mes commandes" });
    expect(link).toHaveAttribute("href", "/mes-commandes");
    expect(link).toHaveTextContent("");
  });

  it("pastille du nombre de commandes dont le statut a changé", async () => {
    tracking.track("CMD-1", "36123456");
    tracking.track("CMD-2", "36123456");
    tracking.setStatus("CMD-1", "SUBMITTED");
    tracking.setStatus("CMD-1", "CONFIRMED");
    await renderWithProviders(<OrderBell />, { session: null });
    const link = screen.getByRole("link", {
      name: "Suivi de mes commandes : 1 commande mise à jour",
    });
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

  it("ouvrir « Mes commandes » efface la pastille de la cloche", async () => {
    server.use(
      http.post(TRACK, () =>
        HttpResponse.json(
          makeTrackResponse([makeTrackedOrder({ reference: "CMD-1", status: "CONFIRMED" })]),
        ),
      ),
    );
    tracking.track("CMD-1", "36123456");
    tracking.setStatus("CMD-1", "SUBMITTED");
    tracking.setStatus("CMD-1", "CONFIRMED");
    await renderRoute("/mes-commandes", { session: null, queryClient: noRetry() });

    await screen.findByText("CMD-1");
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Suivi de mes commandes" })).toBeInTheDocument(),
    );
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

describe("suivi sur tout le site public", () => {
  it("dès l'accueil : notification et pastille quand un statut change", async () => {
    server.use(
      http.post(TRACK, () =>
        HttpResponse.json(
          makeTrackResponse([makeTrackedOrder({ reference: "CMD-7", status: "DELIVERED" })]),
        ),
      ),
    );
    tracking.track("CMD-7", "36123456");
    tracking.setStatus("CMD-7", "CONFIRMED");
    await renderRoute("/", { session: null, queryClient: noRetry() });

    expect(await screen.findByText("Commande CMD-7 mise à jour")).toBeVisible();
    expect(
      await screen.findByRole("link", { name: "Suivi de mes commandes : 1 commande mise à jour" }),
    ).toHaveTextContent("1");
    expect(tracking.statusOf("CMD-7")).toBe("DELIVERED");
  });

  it("aucune commande suivie : aucune requête de suivi", async () => {
    let called = false;
    server.use(
      http.post(TRACK, () => {
        called = true;
        return HttpResponse.json(makeTrackResponse([]));
      }),
    );
    await renderRoute("/", { session: null, queryClient: noRetry() });
    await screen.findByRole("heading", { level: 1 });
    expect(called).toBe(false);
  });
});
