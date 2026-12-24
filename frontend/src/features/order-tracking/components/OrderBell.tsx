import { Bell } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { buttonVariants } from "@/design-system/components/buttonVariants";
import { cn } from "@/shared/lib/cn";

import { useTrackedCount, useUnseenCount } from "../store";

/**
 * Cloche de suivi des commandes dans l'en-tête public (03 §2.8) : visible seulement si ce
 * navigateur suit au moins une commande. La pastille compte les commandes dont le statut a changé
 * depuis la dernière visite de « Mes commandes », où elle mène. Son libellé vient de l'espace commun (toujours chargé), car elle peut
 * apparaître avant que la page de suivi ne charge ses propres textes.
 */
export function OrderBell() {
  const { t } = useTranslation();
  const tracked = useTrackedCount();
  const count = useUnseenCount();
  if (tracked === 0) return null;
  return (
    <Link
      to="/mes-commandes"
      aria-label={count > 0 ? t("nav.ordersUpdated", { count }) : t("nav.orders")}
      className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "relative")}
    >
      <Bell aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-fg tabular-nums"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
