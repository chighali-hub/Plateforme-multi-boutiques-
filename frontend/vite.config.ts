/// <reference types="vitest/config" />
import { fileURLToPath, URL } from "node:url";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// API du backend en développement : http://localhost:8000 sur la machine,
// http://backend:8000 dans Docker (variable posée par docker-compose.yml).
const apiTarget = process.env.VITE_DEV_API_TARGET ?? "http://localhost:8000";

export default defineConfig({
  plugins: [
    react(),
    // React Compiler (babel-plugin-react-compiler 1.x) : mémoïsation automatique.
    babel({ presets: [reactCompilerPreset()] }),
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
      "/api": { target: apiTarget, changeOrigin: true },
      "/media": { target: apiTarget, changeOrigin: true },
    },
  },
  preview: { port: 4173 },
  build: { sourcemap: true, target: "es2022" },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    // Tests Vitest : code de src/ et test de la règle de frontières.
    // Les scénarios Playwright de e2e/ sont lancés par Playwright, jamais par Vitest.
    include: ["src/**/*.test.{ts,tsx}", "eslint-rules/**/*.test.ts"],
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
