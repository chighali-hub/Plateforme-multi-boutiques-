import { defineConfig, devices } from "@playwright/test";

/**
 * Tests de bout en bout (docs/Documentation-frontend/06-strategie-de-tests.md §5).
 * Configuré à la phase 1, sans scénario : les parcours, le script `test:e2e` et le job
 * `front-e2e` de la CI arrivent à la phase 14. Les tests tournent sur la pile Docker
 * complète (frontend sur http://localhost:5173), avec une base remplie par `seed_demo`.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:5173",
    // En cas d'échec : capture d'écran, vidéo et trace conservées (06 §5).
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    trace: "retain-on-failure",
  },
  // Chromium, WebKit (Safari) et un profil téléphone (06 §5).
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
