import { useId } from "react";
import { useTranslation } from "react-i18next";

import { IllustrationGallery } from "./IllustrationGallery";
import { ShowcaseSection } from "./ShowcaseSection";

/** Phase 4, partie 2 : galerie des 31 illustrations d'état. */
export function Phase4Part2() {
  const { t } = useTranslation("design");
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-6">
      <h2 id={titleId} className="text-2xl font-bold text-text">
        {t("phase4part2.title")}
      </h2>
      <ShowcaseSection title={t("phase4part2.gallery.title")} text={t("phase4part2.gallery.text")}>
        <IllustrationGallery />
      </ShowcaseSection>
    </section>
  );
}
