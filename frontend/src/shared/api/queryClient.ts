/**
 * Cache TanStack Query (docs/Documentation-frontend/07-integration-api.md §5) :
 * aucune nouvelle tentative sur une erreur 4xx, 2 au plus pour le réseau et les 5xx en
 * lecture, aucune en écriture.
 */
import { QueryClient } from "@tanstack/react-query";

import { toApiError } from "./errors";

export const MAX_QUERY_RETRIES = 2;

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  const { status, code } = toApiError(error);
  if (code === "REQUEST_CANCELED") return false;
  if (status >= 400 && status < 500) return false;
  return failureCount < MAX_QUERY_RETRIES;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetryQuery },
      mutations: { retry: false },
    },
  });
}

/** Instance de l'application (les tests créent la leur avec `createQueryClient`). */
export const queryClient = createQueryClient();
