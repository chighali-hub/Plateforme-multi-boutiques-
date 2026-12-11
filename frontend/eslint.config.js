import js from "@eslint/js";
import boundaries from "eslint-plugin-boundaries";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

// Propriétés CSS physiques interdites : elles cassent l'affichage en arabe (RTL).
// Utiliser ms-/me-/ps-/pe-/start-/end-/text-start/text-end
// (docs/Documentation-frontend/09-systeme-de-design.md §6).
const PHYSICAL_CLASSES =
  /(^|\s)-?(ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r|scroll-ml|scroll-mr)-|(^|\s)text-(left|right)(\s|$)/;

// Frontières entre dossiers (docs/Documentation-frontend/04-architecture.md §3) :
//   - design-system n'importe rien de features ;
//   - shared n'importe pas features ;
//   - une fonctionnalité n'importe une autre fonctionnalité que par son index.ts.
// Exportée pour le test de la règle (eslint-rules/boundaries.test.ts).
/** @type {import("eslint").Linter.Settings} */
export const boundariesSettings = {
  "boundaries/elements": [
    { type: "design-system", pattern: "src/design-system" },
    { type: "feature", pattern: "src/features/*", capture: ["feature"] },
    { type: "shared", pattern: "src/shared" },
    { type: "app", pattern: "src/app" },
    { type: "test-support", pattern: "src/test" },
  ],
  // Résolution des alias « @/… » de tsconfig.app.json.
  "import/resolver": {
    typescript: { project: "./tsconfig.app.json", alwaysTryTypes: true },
  },
};

/** @type {import("eslint").Linter.RulesRecord} */
export const boundariesRules = {
  "boundaries/dependencies": [
    "error",
    {
      default: "allow",
      policies: [
        {
          from: { element: { types: ["design-system", "shared"] } },
          disallow: { to: { element: { type: "feature" } } },
          message:
            "{{ from.element.type }} ne doit pas importer une fonctionnalité (04-architecture.md §3).",
        },
        {
          from: { element: { type: "feature" } },
          disallow: {
            to: {
              element: {
                type: "feature",
                captured: { feature: "!{{ from.element.captured.feature }}" },
                fileInternalPath: "!index.ts",
              },
            },
          },
          message:
            "Une fonctionnalité n'importe une autre fonctionnalité que par son index.ts (04-architecture.md §3).",
        },
      ],
    },
  ],
};

export default defineConfig([
  globalIgnores([
    "dist",
    "coverage",
    "node_modules",
    "playwright-report",
    "test-results",
    // Fichier généré par `npm run api:types` : jamais modifié à la main.
    "src/shared/api/schema.d.ts",
    // Fichiers volontairement fautifs, vérifiés par eslint-rules/boundaries.test.ts.
    "eslint-rules/fixtures",
  ]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      // Règles des hooks + diagnostics du React Compiler.
      reactHooks.configs.flat["recommended-latest"],
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-restricted-syntax": [
        "error",
        {
          selector: `JSXAttribute[name.name='className'] Literal[value=${PHYSICAL_CLASSES}]`,
          message:
            "Classe physique interdite (RTL) : utiliser ms-/me-/ps-/pe-/start-/end-/text-start/text-end.",
        },
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "dangerouslySetInnerHTML est interdit (08-securite.md §3).",
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: boundariesSettings,
    rules: boundariesRules,
  },
  {
    files: [
      "vite.config.ts",
      "playwright.config.ts",
      "scripts/**/*.mjs",
      "eslint-rules/**/*.ts",
      "scripts/**/*.ts",
      "e2e/**/*.ts",
    ],
    languageOptions: { globals: globals.node },
  },
]);
