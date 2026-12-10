import js from "@eslint/js";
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

export default defineConfig([
  globalIgnores(["dist", "coverage", "node_modules"]),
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
    files: ["vite.config.ts", "scripts/**/*.mjs"],
    languageOptions: { globals: globals.node },
  },
]);
