import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { toast } from "@/design-system/components/toast";

import { useTrackedOrders } from "../api";
import { tracking, useTrackedRefs } from "../store";

/**
 * Suivi des commandes sur tout le site public (03 §2.8) : dès l'ouverture, puis toutes les 60 s
 * quand l'onglet est visible, les commandes suivies sont réinterrogées. Un statut qui change
 * affiche une notification à l'écran et allume la pastille de la cloche jusqu'à la visite de
 * « Mes commandes ». N'affiche rien ; ses textes sont dans l'espace commun, toujours chargé.
 */
export function OrderTrackingWatcher() {
  const { t } = useTranslation();
  const refs = useTrackedRefs();
  const { data: results } = useTrackedOrders(refs, { enabled: refs.length > 0 });

  useEffect(() => {
    if (!results) return;
    for (const order of results) {
      const known = tracking.statusOf(order.reference);
      if (known !== null && known !== order.status) {
        toast.info(t("orderUpdate.title", { reference: order.reference }), {
          description: t(`status.order.${order.status}`),
          id: `order-${order.reference}`,
        });
      }
      tracking.setStatus(order.reference, order.status);
    }
  }, [results, t]);

  return null;
}
