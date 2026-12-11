import { useTranslation } from "react-i18next";

import { Input } from "@/design-system/components/Input";
import { PasswordInput } from "@/design-system/components/PasswordInput";
import { Textarea } from "@/design-system/components/Textarea";

import { FieldStates } from "./FieldStates";

/** `Input`, `Textarea`, `PasswordInput` dans tous leurs états. */
export function TextFieldsGallery() {
  const { t } = useTranslation("design");
  return (
    <div className="flex flex-col gap-8">
      <FieldStates
        title="Input"
        label={t("partB.text.name")}
        render={(state, label) => (
          <Input
            label={label}
            hint={t("partB.text.nameHint")}
            maxLength={40}
            showCount
            placeholder={t("partB.text.namePlaceholder")}
            defaultValue={
              state === "empty" || state === "required" ? "" : t("partB.text.nameValue")
            }
            error={state === "error" ? t("partB.text.nameError") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
      <FieldStates
        title="Textarea"
        label={t("partB.text.description")}
        render={(state, label) => (
          <Textarea
            label={label}
            maxLength={300}
            defaultValue={
              state === "empty" || state === "required" ? "" : t("partB.text.descriptionValue")
            }
            error={state === "error" ? t("partB.text.descriptionError") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
      <FieldStates
        title="PasswordInput"
        label={t("partB.text.password")}
        render={(state, label) => (
          <PasswordInput
            label={label}
            autoComplete="new-password"
            hint={t("partB.text.passwordHint")}
            defaultValue={state === "empty" || state === "required" ? "" : "oasis-2026"}
            error={state === "error" ? t("partB.text.passwordError") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
    </div>
  );
}
