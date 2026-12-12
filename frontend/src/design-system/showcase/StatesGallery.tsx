import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { EmptyState } from "@/design-system/components/EmptyState";
import { ErrorState } from "@/design-system/components/ErrorState";
import { InlineError } from "@/design-system/components/InlineError";
import { SuccessState } from "@/design-system/components/SuccessState";
import { toast } from "@/design-system/components/toast";
import { EmptyCartIllustration } from "@/design-system/illustrations/EmptyCartIllustration";
import { EmptyOrdersIllustration } from "@/design-system/illustrations/EmptyOrdersIllustration";
import { Error404Illustration } from "@/design-system/illustrations/Error404Illustration";
import { ErrorGenericIllustration } from "@/design-system/illustrations/ErrorGenericIllustration";
import { ErrorOfflineIllustration } from "@/design-system/illustrations/ErrorOfflineIllustration";
import { SuccessOrderIllustration } from "@/design-system/illustrations/SuccessOrderIllustration";

import { ShowcaseGroup } from "./ShowcaseGroup";

const PANEL = "w-full rounded-lg border border-border bg-bg";

/** `EmptyState`, `ErrorState`, `SuccessState`, `InlineError` (10 §2). */
export function StatesGallery() {
  const { t } = useTranslation("design");
  const { t: tCommon } = useTranslation();
  const [replays, setReplays] = useState(0);
  const retried = () => toast.info(t("phase4.states.retried"));

  return (
    <div className="flex flex-col gap-6">
      <ShowcaseGroup title={t("phase4.states.empty")}>
        <div className="grid w-full gap-4 lg:grid-cols-2">
          <EmptyState
            className={PANEL}
            headingLevel={3}
            illustration={<EmptyOrdersIllustration />}
            title={t("phase4.states.emptyTitle")}
            description={t("phase4.states.emptyText")}
            action={<Button>{t("phase4.states.emptyAction")}</Button>}
            secondaryAction={<Button variant="ghost">{t("phase4.states.emptySecondary")}</Button>}
          />
          <EmptyState
            className={PANEL}
            headingLevel={3}
            illustration={<EmptyCartIllustration />}
            title={t("phase4.states.slotTitle")}
            description={t("phase4.states.slotText")}
          />
        </div>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("phase4.states.error")}>
        <div className="grid w-full gap-4 lg:grid-cols-3">
          <ErrorState
            className={PANEL}
            headingLevel={3}
            illustration={<ErrorGenericIllustration />}
            onRetry={retried}
            helpLink={<Button variant="link">{t("phase4.states.help")}</Button>}
          />
          <ErrorState
            className={PANEL}
            headingLevel={3}
            illustration={<Error404Illustration />}
            title={tCommon("states.notFound.title")}
            description={tCommon("states.notFound.text")}
            action={<Button variant="outline">{tCommon("states.home")}</Button>}
          />
          <ErrorState
            className={PANEL}
            headingLevel={3}
            illustration={<ErrorOfflineIllustration />}
            title={tCommon("states.offline.title")}
            description={tCommon("states.offline.text")}
            onRetry={retried}
          />
        </div>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("phase4.states.success")}>
        <div className="flex w-full flex-col items-center gap-3">
          <div key={replays} className="grid w-full gap-4 lg:grid-cols-2">
            <SuccessState
              className={PANEL}
              headingLevel={3}
              title={t("phase4.states.successTitle")}
              description={t("phase4.states.successText")}
              actions={<Button>{t("phase4.states.successAction")}</Button>}
            />
            <SuccessState
              className={PANEL}
              headingLevel={3}
              illustration={<SuccessOrderIllustration />}
              title={t("phase4.states.successIllustrated")}
              description={t("phase4.states.successText")}
            />
          </div>
          <Button size="sm" variant="outline" onClick={() => setReplays((count) => count + 1)}>
            <RefreshCw aria-hidden="true" />
            {t("phase4.states.replay")}
          </Button>
        </div>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("phase4.states.inline")}>
        <div className="flex w-full max-w-md flex-col gap-3">
          <InlineError>{t("phase4.states.inlineField")}</InlineError>
          <InlineError variant="form">{t("phase4.states.inlineForm")}</InlineError>
        </div>
      </ShowcaseGroup>
    </div>
  );
}
