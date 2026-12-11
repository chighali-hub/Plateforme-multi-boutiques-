import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { ProgressBar } from "@/design-system/components/ProgressBar";
import { Skeleton } from "@/design-system/components/Skeleton";
import { Spinner } from "@/design-system/components/Spinner";
import { useLanguage } from "@/shared/i18n";
import { formatNumber } from "@/shared/lib/format";

import { ShowcaseGroup } from "./ShowcaseGroup";

const UPLOAD_TOTAL_MB = 120;

/** `Spinner`, `Skeleton`, `ProgressBar` (10 §4). */
export function LoadingGallery() {
  const { t } = useTranslation("design");
  const { t: tCommon } = useTranslation();
  const language = useLanguage();
  const [progress, setProgress] = useState(40);
  const loaded = formatNumber((progress / 100) * UPLOAD_TOTAL_MB, language, {
    maximumFractionDigits: 0,
  });

  return (
    <div className="flex flex-col gap-4">
      <ShowcaseGroup title={t("partA.loading.spinners")}>
        <Spinner size="sm" className="text-primary" />
        <Spinner className="text-primary" />
        <Spinner size="lg" className="text-text-secondary" />
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partA.loading.skeletons")}>
        <div aria-busy="true" className="flex w-full max-w-sm flex-col gap-3">
          <Skeleton shape="block" className="h-32 w-full" />
          <div className="flex items-center gap-3">
            <Skeleton shape="circle" className="size-10 shrink-0" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="w-3/4" />
              <Skeleton className="w-1/2" />
            </div>
          </div>
          <span className="sr-only">{tCommon("feedback.loading")}</span>
        </div>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partA.loading.progress")}>
        <div className="flex w-full max-w-md flex-col gap-4">
          <ProgressBar
            label={t("partA.loading.upload")}
            value={progress}
            valueText={t("partA.loading.uploadSize", {
              loaded,
              total: formatNumber(UPLOAD_TOTAL_MB, language),
            })}
          />
          <ProgressBar label={t("partA.loading.import")} value={progress} />
          <ProgressBar label={t("partA.loading.refresh")} />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={progress >= 100}
              onClick={() => setProgress((value) => Math.min(100, value + 10))}
            >
              {t("partA.loading.advance")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setProgress(0)}>
              {t("partA.loading.reset")}
            </Button>
          </div>
        </div>
      </ShowcaseGroup>
    </div>
  );
}
