import { useTranslation } from "react-i18next";

import { Checkbox } from "@/design-system/components/Checkbox";
import { Combobox } from "@/design-system/components/Combobox";
import { RadioGroup } from "@/design-system/components/RadioGroup";
import { Select } from "@/design-system/components/Select";
import { Switch } from "@/design-system/components/Switch";

import { FieldStates } from "./FieldStates";
import { useShowcaseOptions } from "./useShowcaseOptions";

/** `Select`, `Combobox`, `Checkbox`, `RadioGroup`, `Switch`. */
export function ChoiceFieldsGallery() {
  const { t } = useTranslation("design");
  const { cities, categories, deliveries } = useShowcaseOptions();
  return (
    <div className="flex flex-col gap-8">
      <FieldStates
        title="Select"
        label={t("partB.choices.city")}
        render={(state, label) => (
          <Select
            label={label}
            options={cities}
            defaultValue={state === "filled" || state === "disabled" ? "ndb" : undefined}
            error={state === "error" ? t("partB.choices.cityError") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
      <FieldStates
        title="Combobox"
        label={t("partB.choices.category")}
        render={(state, label) => (
          <Combobox
            label={label}
            options={categories}
            hint={state === "empty" ? t("partB.choices.categoryHint") : undefined}
            defaultValue={state === "filled" || state === "disabled" ? "spices" : ""}
            error={state === "error" ? t("partB.choices.categoryError") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
      <FieldStates
        title="Checkbox"
        label={t("partB.choices.terms")}
        render={(state, label) => (
          <div className="flex flex-col gap-3">
            <Checkbox
              label={label}
              defaultChecked={state === "filled" || state === "disabled"}
              error={state === "error" ? t("partB.choices.termsError") : undefined}
              required={state === "required" || state === "error"}
              disabled={state === "disabled"}
            />
            {state === "filled" && <Checkbox label={t("partB.choices.selectAll")} indeterminate />}
          </div>
        )}
      />
      <FieldStates
        title="RadioGroup"
        label={t("partB.choices.delivery")}
        render={(state, label) => (
          <RadioGroup
            label={label}
            name={`delivery-${state}`}
            options={deliveries}
            defaultValue={state === "filled" || state === "disabled" ? "delivery" : undefined}
            error={state === "error" ? t("partB.choices.deliveryError") : undefined}
            required={state === "required" || state === "error"}
            disabled={state === "disabled"}
          />
        )}
      />
      <FieldStates
        title="Switch"
        label={t("partB.choices.open")}
        render={(state, label) => (
          <Switch
            label={label}
            hint={t("partB.choices.openHint")}
            defaultChecked={state === "filled" || state === "disabled"}
            error={state === "error" ? t("partB.choices.openError") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
    </div>
  );
}
