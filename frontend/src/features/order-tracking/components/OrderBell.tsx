import { Bell } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { buttonVariants } from "@/design-system/components/buttonVariants";
import { cn } from "@/shared/lib/cn";

import { useTrackedCount } from "../store";

/**
 * Cloche de suivi des commandes dans l'en-tête public (03 §6.2) : visible seulement si ce
 * navigateur suit au moins une commande, avec une pastille du nombre de commandes suivies. Elle
 * mène à « Mes commandes ». Son libellé vient de l'espace commun (toujours chargé), car elle peut
 * apparaître avant que la page de suivi ne charge ses propres textes.
 */
export function OrderBell() {
  const { t } = useTranslation();
  const count = useTrackedCount();
  if (count === 0) return null;
  return (
    <Link
      to="/mes-commandes"
      aria-label={t("nav.orders")}
      className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "relative")}
    >
      <Bell aria-hidden="true" />
      <span
        aria-hidden="true"
        className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-fg tabular-nums"
      >
        {count > 99 ? "99+" : count}
      </span>
    </Link>
  );
}
