/**
 * Données de la fonctionnalité « shop-auth » (07 §2) : hooks TanStack Query sur le client typé.
 */
import { useQuery } from "@tanstack/react-query";

import { apiGet } from "@/shared/api/http";
import { qk } from "@/shared/api/queryKeys";

/**
 * Contacts publics de l'administration (`GET /public/platform-info/`) : numéro et lien
 * WhatsApp, e-mail. Chaînes vides quand l'administrateur ne les a pas renseignés.
 */
export function usePlatformInfo({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: qk.platformInfo(),
    queryFn: () => apiGet("/public/platform-info/"),
    enabled,
  });
}
