import { describe, expect, it } from "vitest";

import tokens from "../tokens.css?raw";

describe("animations des fenêtres, menus et bandeaux (09 §7)", () => {
  it("branchées sur les jetons de durée et de courbe", () => {
    expect(tokens).toContain(
      "--animate-dialog-in: dialog-in var(--duration-normal) var(--ease-enter)",
    );
    expect(tokens).toContain(
      "--animate-drawer-in: drawer-in var(--duration-slow) var(--ease-spring-snappy)",
    );
    expect(tokens).toContain("--animate-fade-in: fade-in var(--duration-fast)");
    expect(tokens).toContain("--animate-banner-in: banner-in var(--duration-slow)");
  });

  it("pulsation d'un changement de statut après le fondu de couleur (09 §7.3)", () => {
    expect(tokens).toMatch(
      /--animate-status-pulse: status-pulse var\(--duration-normal\) var\(--ease-standard\)\s+var\(--duration-normal\);/,
    );
    expect(tokens).toContain("@keyframes status-pulse");
  });

  it("ressort « snappy » en CSS dans Oasis, décélération simple dans le Registre (09 §22)", () => {
    expect(tokens).toMatch(/--ease-spring-snappy: linear\(/);
    expect(tokens).toContain("--ease-spring-snappy: var(--ease-enter);");
  });

  it("« réduire les animations » les ramène à 1 ms", () => {
    const reduced = tokens.slice(tokens.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toContain("animation-duration: 1ms !important");
    expect(reduced).toContain("transition-duration: 1ms !important");
  });
});
