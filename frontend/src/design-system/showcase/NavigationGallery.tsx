import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Breadcrumb } from "@/design-system/components/Breadcrumb";
import { Button } from "@/design-system/components/Button";
import { Pagination } from "@/design-system/components/Pagination";
import { Stepper } from "@/design-system/components/Stepper";
import { Tabs } from "@/design-system/components/Tabs";

const COUNT = 69;
const PAGE_SIZE = 20;

/** `Tabs`, `Stepper`, `Breadcrumb`, `Pagination`. */
export function NavigationGallery() {
  const { t } = useTranslation("design");
  const [step, setStep] = useState(1);
  const [page, setPage] = useState(1);
  const last = Math.ceil(COUNT / PAGE_SIZE);
  const steps = [
    { label: t("partC.nav.step1"), description: t("partC.nav.step1Text") },
    { label: t("partC.nav.step2"), description: t("partC.nav.step2Text") },
    { label: t("partC.nav.step3"), description: t("partC.nav.step3Text") },
  ];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted">Tabs</h4>
        <Tabs
          label={t("partC.nav.ordersLabel")}
          tabs={[
            { value: "all", label: t("partC.nav.all"), content: t("partC.nav.allText") },
            { value: "new", label: t("partC.nav.new"), count: 3, content: t("partC.nav.newText") },
            {
              value: "confirmed",
              label: t("partC.nav.confirmed"),
              content: t("partC.nav.confirmedText"),
            },
            { value: "refused", label: t("partC.nav.refused"), disabled: true, content: "" },
          ]}
        />
      </div>
      <div className="flex flex-col gap-3">
        <h4 className="text-sm font-medium text-muted">Stepper</h4>
        <Stepper steps={steps} current={step} />
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            {t("partC.nav.previous")}
          </Button>
          <Button size="sm" disabled={step === steps.length} onClick={() => setStep(step + 1)}>
            {t("partC.nav.next")}
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted">Breadcrumb</h4>
        <Breadcrumb
          items={[
            { label: t("partC.nav.dashboard"), to: "/_design" },
            { label: t("partC.nav.products"), to: "/_design" },
            { label: t("partC.nav.product") },
          ]}
        />
      </div>
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted">Pagination</h4>
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          data={{
            count: COUNT,
            next: page < last ? `?page=${page + 1}` : null,
            previous: page > 1 ? `?page=${page - 1}` : null,
          }}
          onPageChange={setPage}
        />
        <Pagination
          page={6}
          pageSize={10}
          data={{ count: 120, next: "?page=7", previous: "?page=5" }}
          onPageChange={() => {}}
        />
      </div>
    </div>
  );
}
