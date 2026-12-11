import { useId } from "react";
import { useTranslation } from "react-i18next";

import { CardsGallery } from "./CardsGallery";
import { DashboardCardsGallery } from "./DashboardCardsGallery";
import { ShowcaseSection } from "./ShowcaseSection";
import { StatusContactGallery } from "./StatusContactGallery";
import { TableGallery } from "./TableGallery";

/** Partie D de la phase 2 : cartes, états, contacts, tableau de données. */
export function PartD() {
  const { t } = useTranslation("design");
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-6">
      <h2 id={titleId} className="text-2xl font-bold text-text">
        {t("partD.title")}
      </h2>
      <ShowcaseSection title={t("partD.cards.title")} text={t("partD.cards.text")}>
        <CardsGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partD.dashboard.title")} text={t("partD.dashboard.text")}>
        <DashboardCardsGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partD.status.title")} text={t("partD.status.text")}>
        <StatusContactGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partD.table.title")} text={t("partD.table.text")}>
        <TableGallery />
      </ShowcaseSection>
    </section>
  );
}
