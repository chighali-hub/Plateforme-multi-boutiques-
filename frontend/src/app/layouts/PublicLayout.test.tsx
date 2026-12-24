import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

describe("en-tête du site public", () => {
  it("fixé en haut pendant le défilement", async () => {
    await renderRoute("/", { session: null });
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("banner")).toHaveClass("sticky", "top-0");
  });

  it("panier dans l'en-tête sur une page de boutique, absent ailleurs", async () => {
    const shop = await renderRoute("/boutiques/aicha-mode", { session: null });
    const header = await screen.findByRole("banner");
    expect(await within(header).findByRole("button", { name: /Voir le panier/ })).toBeVisible();
    expect(screen.getAllByRole("button", { name: /Voir le panier/ })).toHaveLength(1);
    shop.unmount();

    await renderRoute("/", { session: null });
    await screen.findByRole("heading", { level: 1 });
    expect(
      within(screen.getByRole("banner")).queryByRole("button", { name: /Voir le panier/ }),
    ).toBeNull();
  });

  it("menu du téléphone : liens, langue et thème dans un tiroir", async () => {
    const user = userEvent.setup();
    await renderRoute("/", { session: null });
    await user.click(await screen.findByRole("button", { name: "Ouvrir le menu" }));
    const menu = await screen.findByRole("dialog", { name: "Navigation principale" });
    expect(within(menu).getByRole("link", { name: "Créer votre boutique" })).toHaveAttribute(
      "href",
      "/creer-ma-boutique",
    );
    await user.click(within(menu).getByRole("link", { name: "Se connecter" }));
    expect(screen.queryByRole("dialog", { name: "Navigation principale" })).toBeNull();
  });
});
