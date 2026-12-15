/**
 * Vérification réelle de la connexion (10-illustrations-et-etats.md §3.2, `error-offline`) :
 * `navigator.onLine` ne dit pas si l'API est joignable, seule une réponse de l'API le prouve.
 */
import { onlineManager } from "@tanstack/react-query";

import { confirmOnline } from "@/shared/hooks/useOnlineStatus";

import { apiGet } from "./http";

const CHECK_TIMEOUT_MS = 5000;

/**
 * Interroge `GET /health/`. Si l'API répond, la page est réaffichée et TanStack Query reprend les
 * requêtes qu'il avait mises en pause. Renvoie `false`, sans erreur, si elle ne répond pas.
 */
export async function checkConnection(): Promise<boolean> {
  try {
    await apiGet("/health/", {
      timeout: CHECK_TIMEOUT_MS,
      skipAuthHeader: true,
      skipAuthRefresh: true,
    });
  } catch {
    return false;
  }
  confirmOnline();
  onlineManager.setOnline(true);
  return true;
}
