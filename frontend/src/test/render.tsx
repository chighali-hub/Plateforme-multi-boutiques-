/**
 * Rendu avec les vrais fournisseurs (cache des requêtes, traductions, routeur en mémoire,
 * session), 06-strategie-de-tests.md §2 :
 *
 *   renderWithProviders(<CartDrawer slug="aicha-mode" open />, { lang: "ar", session: null });
 *   await renderRoute("/espace-boutique/commandes", { session: makeShopUser() });
 *
 * - `route` : chemin courant (défaut `/`) ;
 * - `lang` : langue de l'interface (défaut : français) ;
 * - `theme` : `light` ou `dark` (attribut `data-theme` de `<html>`) ;
 * - `session` : utilisateur connecté (jetons fictifs), `null` pour un visiteur, absent pour
 *   laisser la session telle quelle (démarrage en cours).
 */
import { render, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { onTestFinished } from "vitest";

import { Providers } from "@/app/providers";
import { appRoutes } from "@/app/router";
import { createQueryClient } from "@/shared/api/queryClient";
import { bootstrapSession, installSession, startSession, type User } from "@/shared/auth";
import { i18n, type Language } from "@/shared/i18n";

import { makeTokens } from "./factories";

export interface RenderOptions {
  route?: string;
  lang?: Language;
  theme?: "light" | "dark";
  session?: User | null;
  queryClient?: ReturnType<typeof createQueryClient>;
}

type Rendered = RenderResult & {
  router: ReturnType<typeof createMemoryRouter>;
  queryClient: ReturnType<typeof createQueryClient>;
};

/** Langue, thème et session, branchés pour la durée du test. */
async function prepare({ lang, theme, session }: RenderOptions): Promise<void> {
  if (lang) await i18n.changeLanguage(lang);
  if (theme) document.documentElement.setAttribute("data-theme", theme);
  onTestFinished(installSession());
  if (session) startSession(makeTokens(session));
  else if (session === null) await bootstrapSession();
}

function renderRouter(
  router: ReturnType<typeof createMemoryRouter>,
  queryClient = createQueryClient(),
): Rendered {
  onTestFinished(() => router.dispose());
  const result = render(
    <Providers queryClient={queryClient}>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { ...result, router, queryClient };
}

/** Un composant seul, affiché à `route` dans un routeur en mémoire. */
export async function renderWithProviders(
  ui: ReactElement,
  options: RenderOptions = {},
): Promise<Rendered> {
  await prepare(options);
  const router = createMemoryRouter([{ path: "*", element: ui }], {
    initialEntries: [options.route ?? "/"],
  });
  return renderRouter(router, options.queryClient);
}

/** L'application entière (routes, gardes, coquilles) au chemin `path`. */
export async function renderRoute(
  path: string,
  options: Omit<RenderOptions, "route"> = {},
): Promise<Rendered> {
  await prepare(options);
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  return renderRouter(router, options.queryClient);
}
