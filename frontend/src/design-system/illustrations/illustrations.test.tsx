import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { ILLUSTRATIONS } from "./catalog";
import { ImportProcessingIllustration } from "./ImportProcessingIllustration";
import { lazyIllustration } from "./lazyIllustration";

/** Les 31 identifiants de 10 §3, dans l'ordre du document. */
const EXPECTED_IDS = [
  "empty-shops",
  "empty-search",
  "empty-filters",
  "empty-cart",
  "empty-tracked-orders",
  "empty-products",
  "empty-categories",
  "empty-orders",
  "empty-import-errors",
  "empty-notifications",
  "empty-banks",
  "empty-admin-pending",
  "error-404",
  "error-shop-unavailable",
  "error-product-unavailable",
  "error-generic",
  "error-offline",
  "error-forbidden",
  "account-expired",
  "account-blocked",
  "upload-failed",
  "import-failed",
  "success-order",
  "success-submitted",
  "success-import",
  "success-recharged",
  "success-password",
  "welcome",
  "pending-validation",
  "rejected",
  "import-processing",
];

/** Illustrations qui montrent une direction (10 §1) : retournées en arabe. */
const DIRECTIONAL = ["error-404", "success-submitted", "import-processing"];

/** Sources de tout le dossier (illustrations, cadre, coche, aide au chargement). */
const sources = import.meta.glob<string>("./*.tsx", {
  eager: true,
  query: "?raw",
  import: "default",
});
const illustrationSources = Object.entries(sources).filter(([path]) =>
  /^\.\/[A-Z]\w*Illustration\.tsx$/.test(path),
);

const MAX_BYTES = 4 * 1024;
const PASCAL = (id: string) =>
  id
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

describe("catalogue (10 §3)", () => {
  it("exactement les 31 illustrations de 10, dans l'ordre, avec les noms de 10", () => {
    expect(ILLUSTRATIONS.map((entry) => entry.id)).toEqual(EXPECTED_IDS);
    for (const entry of ILLUSTRATIONS) {
      expect(entry.name).toBe(`${PASCAL(entry.id)}Illustration`);
      expect(sources[`./${entry.name}.tsx`]).toBeDefined();
    }
    expect(illustrationSources).toHaveLength(31);
  });

  it("12 vides, 10 erreurs, 5 succès, 4 attente", () => {
    const count = (family: string) =>
      ILLUSTRATIONS.filter((entry) => entry.family === family).length;
    expect([count("empty"), count("error"), count("success"), count("waiting")]).toEqual([
      12, 10, 5, 4,
    ]);
  });

  it("illustrations directionnelles marquées", () => {
    expect(ILLUSTRATIONS.filter((entry) => entry.directional).map((entry) => entry.id)).toEqual(
      DIRECTIONAL,
    );
  });
});

describe("sources : poids, couleurs, sécurité (10 §1, 08)", () => {
  it.each(illustrationSources)("%s : moins de 4 Ko", (_path, source) => {
    expect(new TextEncoder().encode(source).length).toBeLessThan(MAX_BYTES);
  });

  it.each(Object.entries(sources))("%s : uniquement des rôles de couleur", (_path, source) => {
    // Aucune couleur hexadécimale, rgb(), hsl() ou oklch() écrite en dur.
    expect(source).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(source).not.toMatch(/\b(rgba?|hsla?|oklch|oklab)\(/i);
    // Toute couleur passe par un rôle (`var(--…)`), `currentColor` ou `none`.
    for (const [, value] of source.matchAll(/\b(?:fill|stroke|stopColor|color)="([^"]*)"/g)) {
      expect(value).toMatch(/^(none|currentColor|var\(--[a-z-]+\))$/);
    }
  });

  it.each(Object.entries(sources))("%s : SVG sûr", (_path, source) => {
    expect(source).not.toMatch(/<script|foreignObject|dangerouslySetInnerHTML/i);
    expect(source).not.toMatch(/\b(xlinkHref|href)=/);
    expect(source).not.toMatch(/\son[A-Z]\w*=/);
    // Seules les références internes au SVG (`url(#…)`) sont permises.
    for (const [, target] of source.matchAll(/url\(([^)]*)\)/g)) {
      expect(target).toMatch(/^#|^`?#/);
    }
  });
});

describe("rendu", () => {
  it.each(ILLUSTRATIONS.map((entry) => [entry.id, entry] as const))(
    "%s : SVG décoratif 200 × 160, rôles seulement, retournement selon le sens",
    async (_id, entry) => {
      const Illustration = await entry.load();
      const { container } = render(<Illustration />);
      const svg = container.querySelector("svg");
      expect(svg).toHaveAttribute("viewBox", "0 0 200 160");
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("stroke-width", "2");
      for (const element of container.querySelectorAll("[fill], [stroke]")) {
        for (const attribute of ["fill", "stroke"]) {
          const value = element.getAttribute(attribute);
          if (value !== null) expect(value).toMatch(/^(none|var\(--[a-z-]+\))$/);
        }
      }
      const flipped = container.querySelector(".rtl\\:-scale-x-100");
      if (entry.directional) expect(flipped).not.toBeNull();
      else expect(flipped).toBeNull();
    },
  );

  it("succès : coche qui se dessine, coupée si mouvements réduits et dans le Registre ; jamais retournée", async () => {
    for (const entry of ILLUSTRATIONS.filter((item) => item.family === "success")) {
      const Illustration = await entry.load();
      const { container, unmount } = render(<Illustration />);
      const check = container.querySelector(".animate-check-draw");
      expect(check).toHaveClass("motion-reduce:animate-none", "in-data-[space=admin]:animate-none");
      expect(check?.closest(".rtl\\:-scale-x-100")).toBeNull();
      unmount();
    }
  });

  it("import-processing : seule boucle, coupée si mouvements réduits et dans le Registre ; découpe propre à chaque instance", () => {
    const { container } = render(
      <>
        <ImportProcessingIllustration />
        <ImportProcessingIllustration />
      </>,
    );
    const loops = container.querySelectorAll(".motion-safe\\:animate-conveyor");
    expect(loops).toHaveLength(2);
    expect(loops[0]).toHaveClass("in-data-[space=admin]:animate-none");
    const ids = [...container.querySelectorAll("clipPath")].map((clip) => clip.id);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) {
      expect(container.querySelector(`[clip-path="url(#${id})"]`)).not.toBeNull();
    }
  });

  it("aucune violation axe dans une page en arabe", async () => {
    const all = await Promise.all(ILLUSTRATIONS.map((entry) => entry.load()));
    const { container } = await renderWithProviders(
      <div>
        {all.map((Illustration, index) => (
          <Illustration key={EXPECTED_IDS[index]} />
        ))}
      </div>,
      { lang: "ar" },
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("lazyIllustration", () => {
  it("affiche l'illustration une fois chargée ; preload la télécharge à l'avance", async () => {
    const entry = ILLUSTRATIONS.find((item) => item.id === "error-offline");
    if (!entry) throw new Error("error-offline absent");
    const { Illustration, preload } = lazyIllustration(entry.load);
    await expect(preload()).resolves.toBeUndefined();
    const { container } = render(<Illustration data-testid="offline" />);
    expect(await screen.findByTestId("offline")).toBe(container.querySelector("svg"));
  });

  it("module introuvable (réseau coupé) : rien ne s'affiche, aucune erreur", async () => {
    const failing = () => Promise.reject(new Error("réseau coupé"));
    const { Illustration, preload } = lazyIllustration(failing);
    await expect(preload()).resolves.toBeUndefined();
    const { container } = render(
      <p>
        texte
        <Illustration />
      </p>,
    );
    await waitFor(() => expect(container).toHaveTextContent("texte"));
    expect(container.querySelector("svg")).toBeNull();
  });
});
