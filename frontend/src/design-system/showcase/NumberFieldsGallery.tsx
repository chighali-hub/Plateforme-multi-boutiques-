import { useTranslation } from "react-i18next";

import { OtpInput } from "@/design-system/components/OtpInput";
import { PhoneInput } from "@/design-system/components/PhoneInput";
import { PriceInput } from "@/design-system/components/PriceInput";

import { FieldStates } from "./FieldStates";

/** `OtpInput`, `PhoneInput`, `PriceInput` : chiffres latins, champs en ltr. */
export function NumberFieldsGallery() {
  const { t } = useTranslation("design");
  const { t: tCommon } = useTranslation();
  const blank = (state: string) => state === "empty" || state === "required";
  return (
    <div className="flex flex-col gap-8">
      <FieldStates
        title="OtpInput"
        label={t("partB.numbers.otp")}
        render={(state, label) => (
          <OtpInput
            label={label}
            hint={t("partB.numbers.otpHint")}
            defaultValue={blank(state) ? "" : state === "error" ? "111111" : "482913"}
            error={state === "error" ? t("partB.numbers.otpError") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
      <FieldStates
        title="PhoneInput"
        label={t("partB.numbers.phone")}
        render={(state, label) => (
          <PhoneInput
            label={label}
            hint={t("partB.numbers.phoneHint")}
            defaultValue={blank(state) ? "" : state === "error" ? "56123456" : "36 12 34 56"}
            error={state === "error" ? tCommon("field.phoneInvalid") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
      <FieldStates
        title="PriceInput"
        label={t("partB.numbers.price")}
        render={(state, label) => (
          <PriceInput
            label={label}
            defaultValue={blank(state) ? "" : state === "error" ? "2500.5" : "2 500"}
            error={state === "error" ? tCommon("field.priceNotInteger") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
    </div>
  );
}
