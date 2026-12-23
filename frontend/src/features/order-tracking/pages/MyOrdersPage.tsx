import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { buttonVariants } from "@/design-system/components/buttonVariants";
import { EmptyState } from "@/design-system/components/EmptyState";
import { ErrorState } from "@/design-system/components/ErrorState";
import { LoadingState } from "@/design-system/components/LoadingState";
import { Skeleton } from "@/design-system/components/Skeleton";
import { toast } from "@/design-system/components/toast";
import { EmptyTrackedOrdersIllustration } from "@/design-system/illustrations/EmptyTrackedOrdersIllustration";

import { useTrackedOrders } from "../api";
import { TrackedOrderCard } from "../components/TrackedOrderCard";
import { tracking, useTrackedRefs } from "../store";

/**
 * Page « Mes commandes » `/mes-commandes` (03 §2.8). Sans session : le navigateur réinterroge le
 * suivi pour chaque commande mémorisée, toutes les 60 s quand l'onglet est visible. Un statut qui
 * change depuis le dernier affichage déclenche une notification ; la pastille de statut pulse. Sans
 * commande suivie, un état vide invite à découvrir les boutiques.
 */
export function MyOrdersPage() {
  const { t } = useTranslation("order-tracking");
  const { t: tCommon } = useTranslation();
  const refs = useTrackedRefs();
  const query = useTrackedOrders(refs, { enabled: refs.length > 0 });
  const results = query.data;

  // À chaque réponse : un statut différent du dernier connu est notifié, puis mémorisé.
  useEffect(() => {
    if (!results) return;
    for (const order of results) {
      const known = tracking.statusOf(order.reference);
      if (known !== null && known !== order.status) {
        toast.info(t("notification.title", { reference: order.reference }), {
          description: tCommon(`status.order.${order.status}`),
          id: `order-${order.reference}`,
        });
      }
      tracking.setStatus(order.reference, order.status);
    }
  }, [results, t, tCommon]);

  if (refs.length === 0) {
    return (
      <EmptyState
        headingLevel={1}
        illustration={<EmptyTrackedOrdersIllustration />}
        title={t("empty.title")}
        description={t("empty.text")}
        action={
          <Link to="/" className={buttonVariants()}>
            {t("empty.action")}
          </Link>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-text">{t("heading")}</h1>
        <p className="text-text-secondary">{t("subtitle")}</p>
      </header>

      {query.isPending ? (
        <LoadingState label={t("loading")}>
          <OrdersSkeleton />
        </LoadingState>
      ) : !results ? (
        <ErrorState
          announce
          title={t("error.title")}
          description={t("error.text")}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {refs.map((refItem) => (
            <TrackedOrderCard
              key={refItem.reference}
              refItem={refItem}
              order={results.find((order) => order.reference === refItem.reference)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

/** Squelette de la liste pendant le premier chargement du suivi. */
function OrdersSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      {[0, 1].map((row) => (
        <Skeleton key={row} shape="block" className="h-36 w-full rounded-xl" />
      ))}
    </div>
  );
}
