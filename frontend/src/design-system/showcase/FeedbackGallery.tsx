import { useTranslation } from "react-i18next";

import { Banner } from "@/design-system/components/Banner";
import { Button } from "@/design-system/components/Button";
import { toast } from "@/design-system/components/toast";

import { ShowcaseGroup } from "./ShowcaseGroup";

/** Notifications (`toast`, 10 §5) et bandeaux (`Banner`). */
export function FeedbackGallery() {
  const { t } = useTranslation("design");
  return (
    <div className="flex flex-col gap-4">
      <ShowcaseGroup title={t("partC.feedback.toasts")}>
        <Button variant="outline" onClick={() => toast.success(t("partC.feedback.successText"))}>
          {t("partC.feedback.success")}
        </Button>
        <Button variant="outline" onClick={() => toast.info(t("partC.feedback.infoText"))}>
          {t("partC.feedback.info")}
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.warning(t("partC.feedback.warningText"), {
              description: t("partC.feedback.warningDetail"),
            })
          }
        >
          {t("partC.feedback.warning")}
        </Button>
        <Button variant="outline" onClick={() => toast.error(t("partC.feedback.errorText"))}>
          {t("partC.feedback.error")}
        </Button>
      </ShowcaseGroup>
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted">Banner</h4>
        <div className="flex flex-col gap-3">
          <Banner tone="info" title={t("partC.feedback.pendingTitle")}>
            {t("partC.feedback.pendingText")}
          </Banner>
          <Banner tone="success" title={t("partC.feedback.activeTitle")}>
            {t("partC.feedback.activeText")}
          </Banner>
          <Banner
            tone="warning"
            title={t("partC.feedback.expiryTitle")}
            action={<Button size="sm">{t("partC.feedback.recharge")}</Button>}
          >
            {t("partC.feedback.expiryText")}
          </Banner>
          <Banner
            tone="danger"
            title={t("partC.feedback.rejectedTitle")}
            action={
              <Button size="sm" variant="outline">
                {t("partC.feedback.fix")}
              </Button>
            }
          >
            {t("partC.feedback.rejectedText")}
          </Banner>
        </div>
      </div>
    </div>
  );
}
