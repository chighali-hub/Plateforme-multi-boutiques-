import { useId } from "react";
import { useTranslation } from "react-i18next";

import { LanguageSwitch } from "@/design-system/components/LanguageSwitch";
import { ThemeToggle } from "@/design-system/components/ThemeToggle";

import { ButtonGallery } from "./ButtonGallery";
import { FormatGallery } from "./FormatGallery";
import { LoadingGallery } from "./LoadingGallery";
import { ShopColorsDemo } from "./ShopColorsDemo";
import { ShowcaseSection } from "./ShowcaseSection";
import { TokenSwatches } from "./TokenSwatches";

/** Partie A de la phase 2 : jetons, couleurs des boutiques, formatage, boutons, chargement. */
export function PartA() {
  const { t } = useTranslation("design");
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-6">
      <h2 id={titleId} className="text-2xl font-bold text-text">
        {t("partA.title")}
      </h2>
      <ShowcaseSection title={t("partA.colors.title")} text={t("partA.colors.text")}>
        <TokenSwatches />
      </ShowcaseSection>
      <ShowcaseSection title={t("partA.shopColors.title")} text={t("partA.shopColors.text")}>
        <ShopColorsDemo />
      </ShowcaseSection>
      <ShowcaseSection title={t("partA.format.title")} text={t("partA.format.text")}>
        <FormatGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partA.buttons.title")} text={t("partA.buttons.text")}>
        <ButtonGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partA.loading.title")} text={t("partA.loading.text")}>
        <LoadingGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partA.controls.title")} text={t("partA.controls.text")}>
        <div className="flex flex-wrap items-center gap-3">
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </ShowcaseSection>
    </section>
  );
}
