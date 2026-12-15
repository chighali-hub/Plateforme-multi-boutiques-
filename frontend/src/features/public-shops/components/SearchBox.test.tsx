import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import { makePublicShopSuggestion } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

const SUGGEST = "*/api/v1/public/shops/suggest/";

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

/** Champ de recherche de l'accueil (page chargée à la demande : on l'attend). */
function findSearchInput() {
  return screen.findByRole("combobox", { name: "Rechercher une boutique" });
}

describe("SearchBox — suggestions", () => {
  it("n'interroge pas l'API sous 2 caractères, puis suggère après l'attente", async () => {
    let calls = 0;
    server.use(
      http.get(SUGGEST, () => {
        calls += 1;
        return HttpResponse.json([makePublicShopSuggestion({ name: "Aïcha Mode", slug: "aicha" })]);
      }),
    );
    const user = userEvent.setup();
    await renderRoute("/", { session: null });
    const input = await findSearchInput();

    await user.type(input, "a");
    // Au-delà de l'attente de 250 ms : toujours aucune requête pour un seul caractère.
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(calls).toBe(0);

    await user.type(input, "i"); // « ai »
    expect(await screen.findByRole("option", { name: /Aïcha Mode/ })).toBeInTheDocument();
    expect(calls).toBeGreaterThanOrEqual(1);
  });

  it("navigation au clavier : aria-activedescendant puis Entrée ouvre la boutique", async () => {
    server.use(
      http.get(SUGGEST, () =>
        HttpResponse.json([makePublicShopSuggestion({ name: "Aïcha Mode", slug: "aicha-mode" })]),
      ),
    );
    const user = userEvent.setup();
    const { router } = await renderRoute("/", { session: null });
    const input = await findSearchInput();

    await user.type(input, "ai");
    const option = await screen.findByRole("option", { name: /Aïcha Mode/ });

    await user.keyboard("{ArrowDown}");
    expect(option).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", option.id);

    await user.keyboard("{Enter}");
    await waitFor(() => expect(router.state.location.pathname).toBe("/boutiques/aicha-mode"));
  });

  it("choisir une suggestion à la souris ouvre la boutique", async () => {
    server.use(
      http.get(SUGGEST, () =>
        HttpResponse.json([makePublicShopSuggestion({ name: "Khadija", slug: "khadija" })]),
      ),
    );
    const user = userEvent.setup();
    const { router } = await renderRoute("/", { session: null });
    const input = await findSearchInput();

    await user.type(input, "kh");
    expect(input).toHaveAttribute("maxlength", "100");
    const option = await screen.findByRole("option", { name: /Khadija/ });
    // Un clic droit ouvre le menu du navigateur, pas la boutique.
    await user.pointer({ keys: "[MouseRight]", target: option });
    expect(router.state.location.pathname).toBe("/");
    await user.click(option);
    await waitFor(() => expect(router.state.location.pathname).toBe("/boutiques/khadija"));
  });

  it("valider le formulaire lance la recherche vers /recherche?q=", async () => {
    const user = userEvent.setup();
    const { router } = await renderRoute("/", { session: null });
    const input = await findSearchInput();

    await user.type(input, "melehfa{Enter}");
    await waitFor(() => expect(router.state.location.pathname).toBe("/recherche"));
    expect(router.state.location.search).toBe("?q=melehfa");
  });

  it("ArrowUp boucle, Échap et la perte de focus referment la liste", async () => {
    server.use(
      http.get(SUGGEST, () =>
        HttpResponse.json([
          makePublicShopSuggestion({
            name: "Alpha",
            slug: "alpha",
            logo_url: "http://localhost/logo.webp",
          }),
          makePublicShopSuggestion({ name: "Beta", slug: "beta" }),
        ]),
      ),
    );
    const user = userEvent.setup();
    await renderRoute("/", { session: null });
    const input = await findSearchInput();

    await user.type(input, "al");
    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(2);
    const [alpha, beta] = options as [HTMLElement, HTMLElement];
    // Logo d'une suggestion affiché en image (branche avec logo_url).
    expect(alpha.querySelector("img")).not.toBeNull();

    // ArrowUp sans élément actif → dernier, puis remonte au premier.
    await user.keyboard("{ArrowUp}");
    expect(input).toHaveAttribute("aria-activedescendant", beta.id);
    await user.keyboard("{ArrowUp}");
    expect(input).toHaveAttribute("aria-activedescendant", alpha.id);

    // Échap referme la liste.
    await user.keyboard("{Escape}");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    // Rouvrir puis quitter le champ (onBlur) referme aussi.
    await user.type(input, "p");
    await screen.findByRole("listbox");
    await user.tab();
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
});
