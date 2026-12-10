// @vitest-environment node
/**
 * Vérifie la règle de frontières entre dossiers (04-architecture.md §3) sur des fichiers
 * d'exemple placés dans eslint-rules/fixtures/ : ces fichiers contiennent volontairement
 * des importations interdites et sont exclus du lint du projet (eslint.config.js).
 */
import { fileURLToPath } from "node:url";

import { ESLint } from "eslint";
import boundaries from "eslint-plugin-boundaries";
import tseslint from "typescript-eslint";
import { describe, expect, it } from "vitest";

import { boundariesRules, boundariesSettings } from "../eslint.config.js";

const fixturesDir = fileURLToPath(new URL("./fixtures/", import.meta.url));

const eslint = new ESLint({
  cwd: fixturesDir,
  overrideConfigFile: true,
  overrideConfig: [
    {
      files: ["**/*.ts"],
      languageOptions: { parser: tseslint.parser },
      plugins: { boundaries },
      settings: {
        ...boundariesSettings,
        "boundaries/root-path": fixturesDir,
        "import/resolver": {
          typescript: { project: `${fixturesDir}tsconfig.json`, alwaysTryTypes: true },
        },
      },
      rules: boundariesRules,
    },
  ],
});

async function boundaryErrors(file: string): Promise<string[]> {
  const [result] = await eslint.lintFiles([`src/${file}`]);
  return (result?.messages ?? [])
    .filter((message) => message.ruleId === "boundaries/dependencies")
    .map((message) => message.message);
}

describe("frontières entre dossiers", () => {
  it.each([
    "features/cart/usesCatalogIndex.ts",
    "features/cart/usesShared.ts",
    "features/catalog/usesOwnInternal.ts",
  ])("accepte une importation autorisée (%s)", async (file) => {
    await expect(boundaryErrors(file)).resolves.toEqual([]);
  });

  it.each(["features/cart/usesCatalogInternal.ts", "features/cart/usesCatalogRelative.ts"])(
    "refuse l'accès d'une fonctionnalité aux fichiers internes d'une autre (%s)",
    async (file) => {
      const errors = await boundaryErrors(file);
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain("que par son index.ts");
    },
  );

  it.each([
    ["shared/importsFeature.ts", "shared"],
    ["design-system/importsFeature.ts", "design-system"],
  ])("refuse qu'un fichier de %s importe une fonctionnalité", async (file, element) => {
    const errors = await boundaryErrors(file);
    expect(errors).toEqual([
      `${element} ne doit pas importer une fonctionnalité (04-architecture.md §3).`,
    ]);
  });
});
