import { ArrowLeft, ArrowRight, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Button } from "@/design-system/components/Button";
import { buttonVariants, DIRECTIONAL_ICON } from "@/design-system/components/buttonVariants";

import { ShowcaseGroup } from "./ShowcaseGroup";

const VARIANTS = ["primary", "secondary", "outline", "ghost", "danger", "link"] as const;
const SIZES = ["sm", "md", "lg", "dense"] as const;

/** `Button` (09 §9.1) : variantes, tailles, états, icônes. */
export function ButtonGallery() {
  const { t } = useTranslation("design");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!sending) return;
    const timer = window.setTimeout(() => setSending(false), 2000);
    return () => window.clearTimeout(timer);
  }, [sending]);

  return (
    <div className="flex flex-col gap-4">
      <ShowcaseGroup title={t("partA.buttons.variants")}>
        {VARIANTS.map((variant) => (
          <Button key={variant} variant={variant}>
            {t(`partA.buttons.${variant}`)}
          </Button>
        ))}
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partA.buttons.sizes")}>
        {SIZES.map((size) => (
          <Button key={size} size={size} variant="outline">
            {t(`partA.buttons.${size}`)}
          </Button>
        ))}
        <Button size="icon" variant="outline" aria-label={t("partA.buttons.iconOnly")}>
          <Search aria-hidden="true" />
        </Button>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partA.buttons.states")}>
        <Button disabled>{t("partA.buttons.disabled")}</Button>
        <Button variant="secondary" disabled>
          {t("partA.buttons.disabled")}
        </Button>
        <Button loading>{t("partA.buttons.loading")}</Button>
        <Button variant="outline" loading={sending} onClick={() => setSending(true)}>
          {t("partA.buttons.simulate")}
        </Button>
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partA.buttons.icons")}>
        <Button icon={<Plus aria-hidden="true" />}>{t("partA.buttons.add")}</Button>
        <Button
          variant="secondary"
          iconEnd={<ArrowRight aria-hidden="true" className={DIRECTIONAL_ICON} />}
        >
          {t("partA.buttons.next")}
        </Button>
        <Button
          variant="ghost"
          icon={<ArrowLeft aria-hidden="true" className={DIRECTIONAL_ICON} />}
        >
          {t("partA.buttons.back")}
        </Button>
        <Link to="/" className={buttonVariants({ variant: "outline" })}>
          {t("partA.buttons.asLink")}
        </Link>
      </ShowcaseGroup>
    </div>
  );
}
