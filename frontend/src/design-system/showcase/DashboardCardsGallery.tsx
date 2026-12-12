import { useTranslation } from "react-i18next";

import { ExpiryCard } from "@/design-system/components/ExpiryCard";
import { StatCard } from "@/design-system/components/StatCard";

const DAILY = [0, 6000, 4000, 9000, 3000, 12000, 8000, 15000, 11000, 18000];

/** `StatCard` et `ExpiryCard` (trois niveaux de `subscription.level`). */
export function DashboardCardsGallery() {
  const { t } = useTranslation("design");
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted">{t("partD.dashboard.stats")}</h4>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={t("partD.dashboard.revenue")}
            value={125000}
            format="money"
            previous={98000}
            trend={DAILY}
          />
          <StatCard label={t("partD.dashboard.orders")} value={14} previous={18} />
          <StatCard label={t("partD.dashboard.products")} value={280} previous={280} />
          <StatCard label={t("partD.dashboard.pending")} value={4} to="/_design" warnWhenPositive />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted">{t("partD.dashboard.expiry")}</h4>
        <div className="grid gap-4 md:grid-cols-3">
          <ExpiryCard
            subscription={{
              expires_at: "2027-01-09T15:40:00+00:00",
              days_left: 29,
              level: "OK",
              whatsapp_url: "https://wa.me/22222334455?text=Recharge",
            }}
          />
          <ExpiryCard
            subscription={{
              expires_at: "2026-12-16T15:40:00+00:00",
              days_left: 5,
              level: "WARNING",
              whatsapp_url: "https://wa.me/22222334455?text=Recharge",
            }}
          />
          <ExpiryCard
            subscription={{
              expires_at: "2026-12-12T15:40:00+00:00",
              days_left: 1,
              level: "DANGER",
              whatsapp_url: "",
            }}
          />
        </div>
      </div>
    </div>
  );
}
