import { useId } from "react";
import { useTranslation } from "react-i18next";

import { ErrorBoundaryDemo } from "./ErrorBoundaryDemo";
import { ShowcaseSection } from "./ShowcaseSection";
import { SkeletonsGallery } from "./SkeletonsGallery";
import { StatesGallery } from "./StatesGallery";

/** Phase 4, partie 1 : états, squelettes types, pages globales et ErrorBoundary. */
export function Phase4Part1() {
  const { t } = useTranslation("design");
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-6">
      <h2 id={titleId} className="text-2xl font-bold text-text">
        {t("phase4.title")}
      </h2>
      <ShowcaseSection title={t("phase4.states.title")} text={t("phase4.states.text")}>
        <StatesGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("phase4.skeletons.title")} text={t("phase4.skeletons.text")}>
        <SkeletonsGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("phase4.pages.title")} text={t("phase4.pages.text")}>
        <ErrorBoundaryDemo />
      </ShowcaseSection>
    </section>
  );
}
