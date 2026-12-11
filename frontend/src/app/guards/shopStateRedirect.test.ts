import { describe, expect, it } from "vitest";

import type { OnboardingStep, ShopState } from "@/shared/auth";

import { resolveShopRedirect, shopSection } from "./shopStateRedirect";

const B = "/espace-boutique";
const ALL_SECTIONS = [
  "",
  "bienvenue",
  "design",
  "conditions",
  "commandes",
  "commandes/12",
  "produits",
  "produits/nouveau",
  "categories",
  "import",
  "import/4",
  "recharge",
  "profil",
  "parametres",
  "notifications",
] as const;

const path = (section: string) => (section ? `${B}/${section}` : B);

/** Lignes du tableau 03 §4.1 : état, étape, pages accessibles, redirection sinon. */
const ROWS: [ShopState, OnboardingStep | null, readonly string[], string | null][] = [
  ["ONBOARDING", "CHOOSE_DESIGN", ["bienvenue", "design"], `${B}/bienvenue`],
  ["ONBOARDING", "ACCEPT_TERMS", ["design", "conditions"], `${B}/conditions`],
  ["PENDING", "COMPLETED", ["", "notifications", "parametres"], B],
  ["REJECTED", "COMPLETED", ["", "profil", "parametres", "notifications"], B],
  ["ACTIVE", "COMPLETED", ALL_SECTIONS, null],
];

describe("redirections selon l'état de la boutique (03 §4.1)", () => {
  for (const [state, step, allowed, fallback] of ROWS) {
    describe(`${state} / ${step ?? "—"}`, () => {
      it.each(ALL_SECTIONS.map((section) => [section]))("%j", (section) => {
        const first = section.split("/")[0] ?? "";
        const expected = allowed.includes(first) ? null : fallback;
        expect(resolveShopRedirect(state, step, path(section))).toBe(expected);
      });
    });
  }

  it("EXPIRED / BLOCKED : pas de redirection locale (l'API répond 403 à la requête suivante)", () => {
    for (const state of ["EXPIRED", "BLOCKED"] as const) {
      for (const section of ALL_SECTIONS) {
        expect(resolveShopRedirect(state, "COMPLETED", path(section))).toBeNull();
      }
    }
  });

  it("onboarding sans étape connue : première étape", () => {
    expect(resolveShopRedirect("ONBOARDING", null, `${B}/commandes`)).toBe(`${B}/bienvenue`);
    expect(resolveShopRedirect("ONBOARDING", "VERIFY_EMAIL", B)).toBe(`${B}/bienvenue`);
    expect(resolveShopRedirect("ONBOARDING", "COMPLETED", B)).toBe(`${B}/conditions`);
  });

  it("ignore un état inconnu et les chemins hors de l'espace", () => {
    expect(resolveShopRedirect(null, null, `${B}/commandes`)).toBeNull();
    expect(resolveShopRedirect("PENDING", null, "/connexion")).toBeNull();
  });

  it("découpe le chemin de l'espace", () => {
    expect(shopSection(B)).toBe("");
    expect(shopSection(`${B}/`)).toBe("");
    expect(shopSection(`${B}/commandes/3`)).toBe("commandes");
    expect(shopSection("/espace-boutiques")).toBeNull();
  });
});
