import { useTranslation } from "react-i18next";

import { useLanguage } from "@/shared/i18n";
import { contrastRatio, ensureContrast, readableOn } from "@/shared/lib/color";
import { formatNumber } from "@/shared/lib/format";

/** Couleurs qu'une boutique pourrait choisir : foncées, claires, et intermédiaires difficiles. */
const SAMPLES = ["#059669", "#D4A52A", "#E11D48", "#1E4B8F", "#FACC15", "#7C3AED"] as const;

/**
 * `readableOn` et `ensureContrast` (09 §2.5) appliqués à des couleurs de boutique. Les couleurs
 * viennent des données (la boutique les choisit) : elles sont posées en style, pas en classe.
 */
export function ShopColorsDemo() {
  const { t } = useTranslation("design");
  const language = useLanguage();
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {SAMPLES.map((color) => {
        const buttonColor = ensureContrast(color);
        const buttonText = readableOn(buttonColor);
        const ratio = formatNumber(contrastRatio(buttonText, buttonColor), language, {
          maximumFractionDigits: 2,
        });
        return (
          <li key={color} className="flex flex-col gap-2 rounded-md border border-border p-3">
            <code dir="ltr" className="text-xs text-text-secondary">
              {color} → {buttonColor}
            </code>
            <div className="flex items-center gap-2">
              <span
                className="flex h-10 flex-1 items-center justify-center rounded-md text-sm font-semibold"
                style={{ backgroundColor: color, color: readableOn(color) }}
              >
                {t("partA.shopColors.decoration")}
              </span>
              <span
                className="flex h-10 flex-1 items-center justify-center rounded-md text-sm font-semibold"
                style={{ backgroundColor: buttonColor, color: buttonText }}
              >
                {t("partA.shopColors.sample")}
              </span>
            </div>
            <p className="text-xs text-muted">
              {t("partA.shopColors.button")} · {t("partA.shopColors.ratio", { ratio })}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
