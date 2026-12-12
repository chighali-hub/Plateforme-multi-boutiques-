import { useTranslation } from "react-i18next";

import { CardGridSkeleton } from "@/design-system/components/CardGridSkeleton";
import { DashboardSkeleton } from "@/design-system/components/DashboardSkeleton";
import { DetailSkeleton } from "@/design-system/components/DetailSkeleton";
import { LoadingState } from "@/design-system/components/LoadingState";
import { TableSkeleton } from "@/design-system/components/TableSkeleton";

import { ShowcaseGroup } from "./ShowcaseGroup";

/** Squelettes types (10 §4), chacun dans sa zone `LoadingState`. */
export function SkeletonsGallery() {
  const { t } = useTranslation("design");
  return (
    <div className="flex flex-col gap-6">
      <ShowcaseGroup title={t("phase4.skeletons.shops")}>
        <LoadingState>
          <CardGridSkeleton count={4} />
        </LoadingState>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("phase4.skeletons.products")}>
        <LoadingState>
          <CardGridSkeleton variant="product" count={4} />
        </LoadingState>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("phase4.skeletons.table")}>
        <LoadingState>
          <TableSkeleton rows={4} />
        </LoadingState>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("phase4.skeletons.detail")}>
        <LoadingState>
          <DetailSkeleton />
        </LoadingState>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("phase4.skeletons.dashboard")}>
        <LoadingState>
          <DashboardSkeleton />
        </LoadingState>
      </ShowcaseGroup>
    </div>
  );
}
