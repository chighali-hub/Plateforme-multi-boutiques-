import { useTranslation } from "react-i18next";

import { PhoneLink } from "@/design-system/components/PhoneLink";
import { StatusBadge } from "@/design-system/components/StatusBadge";
import { WhatsAppButton } from "@/design-system/components/WhatsAppButton";

import { ShowcaseGroup } from "./ShowcaseGroup";

/** `StatusBadge` (tous les états), `PhoneLink`, `WhatsAppButton`. */
export function StatusContactGallery() {
  const { t } = useTranslation("design");
  return (
    <div className="flex flex-col gap-4">
      <ShowcaseGroup title={t("partD.status.orders")}>
        <StatusBadge kind="order" status="SUBMITTED" />
        <StatusBadge kind="order" status="CONFIRMED" />
        <StatusBadge kind="order" status="DELIVERED" />
        <StatusBadge kind="order" status="REJECTED" />
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partD.status.shops")}>
        <StatusBadge kind="shop" status="ONBOARDING" />
        <StatusBadge kind="shop" status="PENDING" />
        <StatusBadge kind="shop" status="ACTIVE" />
        <StatusBadge kind="shop" status="ACTIVE" daysLeft={3} />
        <StatusBadge kind="shop" status="REJECTED" />
        <StatusBadge kind="shop" status="EXPIRED" />
        <StatusBadge kind="shop" status="BLOCKED" />
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partD.status.products")}>
        <StatusBadge kind="product" status="DRAFT" />
        <StatusBadge kind="product" status="PUBLISHED" />
        <StatusBadge kind="product" status="UNAVAILABLE" />
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partD.status.contacts")}>
        <PhoneLink phone="36123456" />
        <WhatsAppButton phone="36123456" text={t("partD.status.whatsappText")} />
        <WhatsAppButton phone="22334455" variant="outline" size="sm">
          {t("partD.status.contactShop")}
        </WhatsAppButton>
      </ShowcaseGroup>
    </div>
  );
}
