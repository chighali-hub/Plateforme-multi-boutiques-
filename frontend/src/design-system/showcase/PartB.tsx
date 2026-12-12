import { useId } from "react";
import { useTranslation } from "react-i18next";

import { ChoiceFieldsGallery } from "./ChoiceFieldsGallery";
import { FileColorGallery } from "./FileColorGallery";
import { NumberFieldsGallery } from "./NumberFieldsGallery";
import { ShowcaseSection } from "./ShowcaseSection";
import { TextFieldsGallery } from "./TextFieldsGallery";
import { TrialForm } from "./TrialForm";

/** Partie B de la phase 2 : champs de formulaire (09 §9.1). */
export function PartB() {
  const { t } = useTranslation("design");
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-6">
      <h2 id={titleId} className="text-2xl font-bold text-text">
        {t("partB.title")}
      </h2>
      <ShowcaseSection title={t("partB.text.title")} text={t("partB.text.text")}>
        <TextFieldsGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partB.numbers.title")} text={t("partB.numbers.text")}>
        <NumberFieldsGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partB.files.title")} text={t("partB.files.text")}>
        <FileColorGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partB.choices.title")} text={t("partB.choices.text")}>
        <ChoiceFieldsGallery />
      </ShowcaseSection>
      <ShowcaseSection title={t("partB.form.title")} text={t("partB.form.text")}>
        <TrialForm />
      </ShowcaseSection>
    </section>
  );
}
