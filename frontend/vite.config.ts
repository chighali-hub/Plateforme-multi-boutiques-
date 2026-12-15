/// <reference types="vitest/config" />
import { fileURLToPath, URL } from "node:url";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// API du backend en développement : http://localhost:8000 sur la machine,
// http://backend:8000 dans Docker (variable posée par docker-compose.yml).
const apiTarget = process.env.VITE_DEV_API_TARGET ?? "http://localhost:8000";

// Mesure de couverture (`npm run test -- --coverage`) : sans le React Compiler. Ses emplacements
// de cache ajoutent des branches qui n'existent pas dans le code source (code généré, exclu de la
// mesure par 06). `npm run test`, le serveur de développement et le build gardent le compilateur.
const measuringCoverage = process.argv.includes("--coverage");

export default defineConfig({
  plugins: [
    react(),
    // React Compiler (babel-plugin-react-compiler 1.x) : mémoïsation automatique.
    ...(measuringCoverage ? [] : [babel({ presets: [reactCompilerPreset()] })]),
    tailwindcss(),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // Même origine que l'API : pas de CORS en développement.
    proxy: {
      // L'hôte du navigateur est transmis tel quel (pas de `changeOrigin`) : le backend construit
      // avec lui les adresses des images, sinon `http://backend:8000/…`, injoignable du navigateur.
      "/api": { target: apiTarget },
      "/media": { target: apiTarget },
    },
  },
  preview: { port: 4173 },
  build: {
    target: "es2022",
    // Cartes de source produites pour le débogage, sans lien dans le JavaScript ; l'image de
    // production ne les contient pas (Dockerfile) : le code source n'est pas téléchargeable.
    sourcemap: "hidden",
    // Jamais de police intégrée au CSS en `data:` : la CSP (`font-src 'self'`) la refuserait.
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    // Tests Vitest : code de src/, test de la règle de frontières et des scripts.
    // Les scénarios Playwright de e2e/ sont lancés par Playwright, jamais par Vitest.
    include: ["src/**/*.test.{ts,tsx}", "eslint-rules/**/*.test.ts", "scripts/**/*.test.ts"],
    exclude: ["e2e/**", "node_modules/**"],
    css: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/main.tsx", "src/test/**", "src/**/*.d.ts"],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
