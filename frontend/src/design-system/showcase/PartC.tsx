import { useId } from "react";
import { useTranslation } from "react-i18next";

import { FeedbackGallery } from "./FeedbackGallery";
import { FloatingGallery } from "./FloatingGallery";
import { NavigationGallery } from "./NavigationGallery";
import { OverlayGallery } from "./OverlayGallery";
import { ShowcaseSection } from "./ShowcaseSection";

/** Partie C de la phase 2 : fenêtres, navigation et retours. */
export function PartC() {
  const { t } = useTranslation("design");
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-6">
      <h2 id={titleId} className="text-2xl font-bold text-text">
        {t("partC.title")}
      </h2>
      <ShowcaseSection title={t("partC.overlays.title")} text={t("partC.overlays.text")}>
        <OverlayGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partC.floating.title")} text={t("partC.floating.text")}>
        <FloatingGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partC.feedback.title")} text={t("partC.feedback.text")}>
        <FeedbackGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partC.nav.title")} text={t("partC.nav.text")}>
        <NavigationGallery />
      </ShowcaseSection>
    </section>
  );
}
