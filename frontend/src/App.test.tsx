import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { App } from "./App";

const mockHealth = (ok: boolean) =>
  vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue({ ok, json: async () => ({ status: "ok" }) } as Response);

describe("page du socle", () => {
  it("affiche « API connectée » quand l'API répond", async () => {
    mockHealth(true);
    render(<App />);
    expect(screen.getByRole("status")).toHaveTextContent("Vérification de l'API…");
    expect(await screen.findByText("API connectée")).toBeInTheDocument();
  });

  it("affiche « API injoignable » quand l'API ne répond pas", async () => {
    mockHealth(false);
    render(<App />);
    expect(await screen.findByText("API injoignable")).toBeInTheDocument();
  });

  it("bascule entre mode clair et mode sombre", async () => {
    mockHealth(true);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Mode sombre" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    await user.click(screen.getByRole("button", { name: "Mode clair" }));
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
