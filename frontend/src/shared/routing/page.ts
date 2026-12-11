/**
 * Déclaration des pages dans les `routes.tsx` des fonctionnalités (05-regles-de-travail.md §5).
 *
 * Chaque page porte un `handle` : l'espace de noms de traduction de sa fonctionnalité et la clé
 * de son titre (titre de l'onglet, 04 §4). L'espace de noms est chargé à la demande avec la page.
 *
 * Phase 3 : toutes les pages affichent `PlaceholderPage`. Une fonctionnalité remplace ensuite
 * `component` par sa vraie page, chargée à la demande elle aussi.
 */
import type { ComponentType } from "react";
import type { RouteObject } from "react-router";

import { i18n } from "@/shared/i18n";

export interface PageHandle {
  /** Espace de noms de traduction (`common` ou le nom de la fonctionnalité). */
  ns: string;
  /** Clé du titre de la page dans cet espace de noms. */
  title: string;
}

export function isPageHandle(value: unknown): value is PageHandle {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { ns?: unknown }).ns === "string" &&
    typeof (value as { title?: unknown }).title === "string"
  );
}

type ComponentLoader = () => Promise<ComponentType>;

const placeholder: ComponentLoader = () =>
  import("./PlaceholderPage").then((module) => module.PlaceholderPage);

function lazyPage(ns: string, component: ComponentLoader) {
  return async () => {
    const [Component] = await Promise.all([component(), i18n.loadNamespaces(ns)]);
    return { Component };
  };
}

export interface PageOptions {
  ns: string;
  title: string;
  /** Page réelle ; par défaut, la page vide de la phase 3. */
  component?: ComponentLoader;
}

/** Page à un chemin relatif (`commandes/:id`). */
export function page(
  path: string,
  { ns, title, component = placeholder }: PageOptions,
): RouteObject {
  return { path, handle: { ns, title } satisfies PageHandle, lazy: lazyPage(ns, component) };
}

/** Page d'accueil de son parent (`/`, `/espace-boutique`). */
export function indexPage({ ns, title, component = placeholder }: PageOptions): RouteObject {
  return { index: true, handle: { ns, title } satisfies PageHandle, lazy: lazyPage(ns, component) };
}
