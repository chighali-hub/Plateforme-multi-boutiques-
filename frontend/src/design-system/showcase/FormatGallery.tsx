import { useTranslation } from "react-i18next";

import { DateTime } from "@/design-system/components/DateTime";
import { Price } from "@/design-system/components/Price";
import type { DateFormat } from "@/shared/lib/format";

import { ShowcaseGroup } from "./ShowcaseGroup";

const AMOUNTS = [2500, "149.90", 1250000, 0] as const;
const DATE_FORMATS: readonly DateFormat[] = ["date", "long", "dateTime", "time"];
const SAMPLE_DATE = "2026-12-11T14:05:00Z";

/** `Price` et `DateTime` (09 §3) dans la langue affichée. */
export function FormatGallery() {
  const { t } = useTranslation("design");
  return (
    <div className="flex flex-col gap-4">
      <ShowcaseGroup title={t("partA.format.amounts")}>
        {AMOUNTS.map((amount) => (
          <Price
            key={String(amount)}
            amount={amount}
            className="rounded-md bg-surface-sunken px-3 py-1.5 font-semibold"
          />
        ))}
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partA.format.dates")}>
        <dl className="grid w-full gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
          {DATE_FORMATS.map((format) => (
            <div key={format} className="contents">
              <dt className="text-sm text-muted">{t(`partA.format.${format}`)}</dt>
              <dd>
                <DateTime value={SAMPLE_DATE} format={format} />
              </dd>
            </div>
          ))}
        </dl>
      </ShowcaseGroup>
    </div>
  );
}
