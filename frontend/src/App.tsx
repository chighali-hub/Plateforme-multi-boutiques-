import { useEffect, useState } from "react";

import { fetchApiStatus, type ApiStatus } from "@/shared/lib/apiHealth";
import {
  applyThemePreference,
  readThemePreference,
  resolveTheme,
  type ResolvedTheme,
} from "@/shared/lib/theme";

/**
 * Page provisoire du socle frontend : vérifie la chaîne Vite → API et le thème.
 * Elle sera remplacée par le routeur et les espaces à la phase 3
 * (docs/Documentation-frontend/02-phases.md).
 */
export function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");
  const [theme, setTheme] = useState<ResolvedTheme>(() => resolveTheme(readThemePreference()));

  useEffect(() => {
    const controller = new AbortController();
    fetchApiStatus(controller.signal).then(setApiStatus);
    return () => controller.abort();
  }, []);

  const toggleTheme = () => setTheme(applyThemePreference(theme === "dark" ? "light" : "dark"));

  const statusLabel = {
    checking: "Vérification de l'API…",
    ok: "API connectée",
    unreachable: "API injoignable",
  }[apiStatus];

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <header className="flex items-center justify-between gap-4">
        <p className="text-sm font-semibold text-primary">Plateforme multi-boutiques</p>
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-md border border-border-input bg-surface px-3 py-1.5 text-sm font-medium text-text transition-colors duration-150 ease-standard hover:bg-surface-sunken"
        >
          {theme === "dark" ? "Mode clair" : "Mode sombre"}
        </button>
      </header>
      <section className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-text">Socle frontend prêt</h1>
        <p className="mt-3 text-text-secondary">
          React 19 avec React Compiler, Vite et Tailwind CSS 4. Le système de design, les routes et
          les trois espaces arrivent avec les phases suivantes.
        </p>
        <p
          role="status"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary"
        >
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${apiStatus === "ok" ? "bg-success" : apiStatus === "unreachable" ? "bg-danger" : "bg-warning"}`}
          />
          {statusLabel}
        </p>
      </section>
    </main>
  );
}
