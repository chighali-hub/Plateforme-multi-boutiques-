/**
 * Suivi des commandes (phase 7) : `POST /public/orders/track/`. Le navigateur n'a pas de session ;
 * il réinterroge le serveur avec le couple (téléphone, références) de chaque commande suivie. Les
 * références sont regroupées par téléphone (l'API prend un seul téléphone par appel), puis les
 * réponses sont fusionnées. Sondage toutes les 60 s quand l'onglet est visible (03 §2.8).
 */
import { useQuery } from "@tanstack/react-query";

import { apiPost } from "@/shared/api/http";
import { qk } from "@/shared/api/queryKeys";

import type { TrackedRef } from "./store";
import type { TrackedOrder } from "./types";

/** Délai du sondage du suivi (03 §2.8). */
export const TRACK_POLL_INTERVAL = 60_000;

interface PhoneGroup {
  phone: string;
  references: string[];
}

/** L'API accepte au plus 20 références par appel (03-reference-api.md, `POST /public/orders/track/`). */
export const TRACK_MAX_REFERENCES = 20;

/**
 * Regroupe les références par téléphone (références uniques, ordre stable), puis découpe chaque
 * groupe en appels de 20 références au plus.
 */
export function groupByPhone(refs: readonly TrackedRef[]): PhoneGroup[] {
  const byPhone = new Map<string, string[]>();
  for (const { phone, reference } of refs) {
    const references = byPhone.get(phone) ?? [];
    if (!references.includes(reference)) references.push(reference);
    byPhone.set(phone, references);
  }
  const groups: PhoneGroup[] = [];
  for (const [phone, references] of byPhone) {
    for (let start = 0; start < references.length; start += TRACK_MAX_REFERENCES) {
      groups.push({ phone, references: references.slice(start, start + TRACK_MAX_REFERENCES) });
    }
  }
  return groups;
}

/** Interroge le suivi pour toutes les commandes suivies et fusionne les résultats. */
export function useTrackedOrders(
  refs: readonly TrackedRef[],
  { enabled = true }: { enabled?: boolean } = {},
) {
  const groups = groupByPhone(refs);
  return useQuery({
    queryKey: qk.trackOrders(groups),
    queryFn: async () => {
      const responses = await Promise.all(
        groups.map((group) =>
          apiPost("/public/orders/track/", {
            customer_phone: group.phone,
            references: group.references,
          }),
        ),
      );
      return responses.flatMap((response) => response.results);
    },
    enabled: enabled && groups.length > 0,
    refetchInterval: TRACK_POLL_INTERVAL,
    // Pas de sondage quand l'onglet n'est pas au premier plan (03 §2.8 : « quand c'est visible »).
    refetchIntervalInBackground: false,
  });
}

export type { TrackedOrder };
