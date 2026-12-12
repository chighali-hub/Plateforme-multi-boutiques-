import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { Checkbox } from "@/design-system/components/Checkbox";
import { Combobox } from "@/design-system/components/Combobox";
import { OtpInput } from "@/design-system/components/OtpInput";
import { PhoneInput } from "@/design-system/components/PhoneInput";
import { PriceInput } from "@/design-system/components/PriceInput";
import { Select } from "@/design-system/components/Select";

import { useShowcaseOptions } from "./useShowcaseOptions";

/**
 * Formulaire d'essai : montre ce que le navigateur enverrait (numéro normalisé, montant
 * entier, valeurs des listes). Rien n'est envoyé ni conservé.
 */
export function TrialForm() {
  const { t } = useTranslation("design");
  const { cities, categories } = useShowcaseOptions();
  const [sent, setSent] = useState<string | null>(null);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setSent(JSON.stringify(values, null, 2));
  };

  return (
    <form
      aria-label={t("partB.form.title")}
      onSubmit={onSubmit}
      className="grid gap-5 sm:grid-cols-2"
    >
      <PhoneInput label={t("partB.numbers.phone")} name="phone" required />
      <PriceInput label={t("partB.numbers.price")} name="price" required />
      <Select label={t("partB.choices.city")} name="city" options={cities} required />
      <Combobox label={t("partB.choices.category")} name="category" options={categories} />
      <OtpInput label={t("partB.numbers.otp")} name="code" />
      <Checkbox
        label={t("partB.choices.terms")}
        name="terms"
        value="yes"
        required
        className="self-end"
      />
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <Button type="submit">{t("partB.form.submit")}</Button>
        <Button type="reset" variant="outline" onClick={() => setSent(null)}>
          {t("partB.form.reset")}
        </Button>
      </div>
      {sent !== null && (
        <div className="flex flex-col gap-2 sm:col-span-2">
          <h4 className="text-sm font-medium text-text">{t("partB.form.sent")}</h4>
          <pre
            dir="ltr"
            className="overflow-x-auto rounded-md bg-surface-sunken p-3 text-start text-xs text-text"
          >
            {sent}
          </pre>
        </div>
      )}
    </form>
  );
}
