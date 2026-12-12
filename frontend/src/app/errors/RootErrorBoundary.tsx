import { SpaceRoot } from "@/design-system/components/SpaceRoot";

import { RouteErrorBoundary } from "./RouteErrorBoundary";

/**
 * Dernier filet : erreur dans une coquille elle-même (module d'un espace qui ne se charge pas).
 * Pas de coquille à réutiliser : une page minimale, aux couleurs du site public.
 */
export function RootErrorBoundary() {
  return (
    <SpaceRoot space="public" className="flex min-h-dvh flex-col justify-center bg-bg text-text">
      <main className="p-4">
        <RouteErrorBoundary />
      </main>
    </SpaceRoot>
  );
}
