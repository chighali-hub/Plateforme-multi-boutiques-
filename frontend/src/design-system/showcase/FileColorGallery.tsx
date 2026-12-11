import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { ColorPicker } from "@/design-system/components/ColorPicker";
import { FileDropzone } from "@/design-system/components/FileDropzone";

import { FieldStates } from "./FieldStates";

/** Envoi simulé : la barre avance de 10 % toutes les 300 ms après le choix d'une image. */
function SimulatedUpload({ label }: { label: string }) {
  const { t } = useTranslation("design");
  const [progress, setProgress] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (progress === undefined || progress >= 100) return;
    const timer = window.setTimeout(() => setProgress(Math.min(100, progress + 10)), 300);
    return () => window.clearTimeout(timer);
  }, [progress]);
  return (
    <FileDropzone
      label={label}
      hint={t("partB.files.hint")}
      progress={progress}
      onChange={(file) => setProgress(file ? 0 : undefined)}
    />
  );
}

/** `FileDropzone` et `ColorPicker`. */
export function FileColorGallery() {
  const { t } = useTranslation("design");
  return (
    <div className="flex flex-col gap-8">
      <FieldStates
        title="FileDropzone"
        label={t("partB.files.image")}
        render={(state, label) =>
          state === "filled" ? (
            <SimulatedUpload label={label} />
          ) : (
            <FileDropzone
              label={label}
              error={state === "error" ? t("partB.files.serverError") : undefined}
              required={state === "required"}
              disabled={state === "disabled"}
            />
          )
        }
      />
      <FieldStates
        title="ColorPicker"
        label={t("partB.colors.primary")}
        render={(state, label) => (
          <ColorPicker
            label={label}
            hint={state === "filled" ? t("partB.colors.lightHint") : undefined}
            defaultValue={state === "filled" ? "#FACC15" : "#059669"}
            error={state === "error" ? t("partB.colors.error") : undefined}
            required={state === "required"}
            disabled={state === "disabled"}
          />
        )}
      />
    </div>
  );
}
