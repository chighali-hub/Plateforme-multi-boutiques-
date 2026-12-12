import { useId } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";

export type ShowcaseSpace = "public" | "admin";

const SPACES: readonly { value: ShowcaseSpace; label: "toolbar.oasis" | "toolbar.registre" }[] = [
  { value: "public", label: "toolbar.oasis" },
  { value: "admin", label: "toolbar.registre" },
];

/** Choix du thème de l'espace dans l'aperçu : Oasis (`public`) ou Registre (`admin`), 09. */
export function SpaceSwitch({
  value,
  onChange,
}: {
  value: ShowcaseSpace;
  onChange: (space: ShowcaseSpace) => void;
}) {
  const { t } = useTranslation("design");
  const name = useId();
  return (
    <fieldset className="inline-flex items-center gap-0.5 rounded-md border border-border-input bg-surface p-0.5">
      <legend className="sr-only">{t("toolbar.space")}</legend>
      {SPACES.map((space) => (
        <label
          key={space.value}
          className={cn(
            "inline-flex h-10 cursor-pointer items-center rounded-sm px-3 text-sm font-medium text-text-secondary sm:h-8.5",
            "transition-colors duration-(--duration-fast) ease-standard hover:bg-surface-sunken hover:text-text",
            "has-checked:bg-primary-soft has-checked:text-primary",
            "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
          )}
        >
          <input
            type="radio"
            name={name}
            value={space.value}
            checked={value === space.value}
            onChange={() => onChange(space.value)}
            className="sr-only"
          />
          {t(space.label)}
        </label>
      ))}
    </fieldset>
  );
}
