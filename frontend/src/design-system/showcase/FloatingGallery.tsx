import { Copy, Ellipsis, Eye, Pencil, Search, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { Checkbox } from "@/design-system/components/Checkbox";
import { DropdownMenu } from "@/design-system/components/DropdownMenu";
import { Popover } from "@/design-system/components/Popover";
import { Select } from "@/design-system/components/Select";
import { toast } from "@/design-system/components/toast";
import { Tooltip } from "@/design-system/components/Tooltip";

import { ShowcaseGroup } from "./ShowcaseGroup";
import { useShowcaseOptions } from "./useShowcaseOptions";

/** `Popover`, `Tooltip`, `DropdownMenu`. */
export function FloatingGallery() {
  const { t } = useTranslation("design");
  const { cities } = useShowcaseOptions();
  const notify = (label: string) => () => toast.info(t("partC.floating.chosen", { label }));
  return (
    <div className="flex flex-col gap-4">
      <ShowcaseGroup title="Popover">
        <Popover
          label={t("partC.floating.filters")}
          trigger={<Button variant="outline">{t("partC.floating.filters")}</Button>}
        >
          <div className="flex flex-col gap-3">
            <Select label={t("partC.overlays.city")} options={cities} />
            <Checkbox label={t("partC.floating.inStock")} defaultChecked />
          </div>
        </Popover>
      </ShowcaseGroup>
      <ShowcaseGroup title="Tooltip">
        <Tooltip content={t("partC.floating.searchHint")}>
          <Button size="icon" variant="outline" aria-label={t("partC.floating.search")}>
            <Search aria-hidden="true" />
          </Button>
        </Tooltip>
        <Tooltip content={t("partC.floating.copyHint")} side="bottom">
          <Button variant="outline">
            <Copy aria-hidden="true" />
            {t("partC.floating.copy")}
          </Button>
        </Tooltip>
      </ShowcaseGroup>
      <ShowcaseGroup title="DropdownMenu">
        <DropdownMenu
          trigger={
            <Button size="icon" variant="outline" aria-label={t("partC.floating.moreActions")}>
              <Ellipsis aria-hidden="true" />
            </Button>
          }
          items={[
            { type: "label", label: t("partC.floating.productActions") },
            {
              label: t("partC.floating.view"),
              icon: Eye,
              onSelect: notify(t("partC.floating.view")),
            },
            {
              label: t("partC.floating.edit"),
              icon: Pencil,
              onSelect: notify(t("partC.floating.edit")),
            },
            {
              label: t("partC.floating.duplicate"),
              icon: Copy,
              onSelect: notify(t("partC.floating.duplicate")),
              disabled: true,
            },
            { type: "separator" },
            {
              label: t("partC.floating.remove"),
              icon: Trash2,
              tone: "danger",
              onSelect: notify(t("partC.floating.remove")),
            },
          ]}
        />
      </ShowcaseGroup>
    </div>
  );
}
