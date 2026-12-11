/**
 * Contrôle d'accessibilité automatique avec axe-core (06-strategie-de-tests.md).
 *
 * `expect(await axe(container)).toHaveNoViolations()` échoue sur toute violation grave
 * (`serious`) ou critique (`critical`). Le contraste des couleurs n'est pas mesurable dans
 * jsdom (aucun rendu CSS) : il est vérifié sur les jetons par `npm run check:contrast`
 * (09 §23, CI) et sur les pages par les tests de bout en bout.
 */
import axeCore, { type AxeResults, type Result } from "axe-core";
import { expect } from "vitest";

const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

export async function axe(container: Element): Promise<AxeResults> {
  return axeCore.run(container, {
    resultTypes: ["violations"],
    rules: { "color-contrast": { enabled: false } },
  });
}

function describeViolation(violation: Result): string {
  const targets = violation.nodes.map((node) => `    ${node.target.join(" ")}`).join("\n");
  return `- [${violation.impact ?? "?"}] ${violation.id} : ${violation.help}\n${targets}`;
}

expect.extend({
  toHaveNoViolations(results: AxeResults) {
    const blocking = results.violations.filter((violation) =>
      BLOCKING_IMPACTS.has(violation.impact ?? ""),
    );
    return {
      pass: blocking.length === 0,
      message: () =>
        blocking.length === 0
          ? "Aucune violation d'accessibilité attendue."
          : `Violations d'accessibilité :\n${blocking.map(describeViolation).join("\n")}`,
    };
  },
});

declare module "vitest" {
  // Paramètres imposés par la déclaration de Vitest (fusion d'interfaces) : `T` n'est pas utilisé ici.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown> {
    /** Aucune violation grave ou critique dans les résultats d'`axe()`. */
    toHaveNoViolations: () => R;
  }
}
