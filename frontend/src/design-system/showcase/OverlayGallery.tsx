import { ShoppingBag } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { AlertDialog } from "@/design-system/components/AlertDialog";
import { Button } from "@/design-system/components/Button";
import { Dialog } from "@/design-system/components/Dialog";
import { DialogClose } from "@/design-system/components/DialogClose";
import { Drawer } from "@/design-system/components/Drawer";
import { Input } from "@/design-system/components/Input";
import { Select } from "@/design-system/components/Select";
import { Textarea } from "@/design-system/components/Textarea";
import { toast } from "@/design-system/components/toast";

import { ShowcaseGroup } from "./ShowcaseGroup";
import { useShowcaseOptions } from "./useShowcaseOptions";

/** `Dialog`, `AlertDialog` (destructrice et neutre), `Drawer`, avec un `Select` à l'intérieur. */
export function OverlayGallery() {
  const { t } = useTranslation("design");
  const { cities } = useShowcaseOptions();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  const block = async () => {
    if (reason.trim().length < 5) {
      setReasonError(t("partC.overlays.reasonError"));
      reasonRef.current?.focus();
      throw new Error("motif trop court");
    }
    await new Promise((resolve) => window.setTimeout(resolve, 800));
    setReason("");
    setReasonError(null);
    toast.success(t("partC.overlays.blocked"));
  };

  return (
    <div className="flex flex-col gap-4">
      <ShowcaseGroup title={t("partC.overlays.dialogs")}>
        <Dialog
          title={t("partC.overlays.dialogTitle")}
          description={t("partC.overlays.dialogText")}
          trigger={<Button variant="outline">{t("partC.overlays.openDialog")}</Button>}
          footer={
            <>
              <DialogClose>
                <Button variant="outline">{t("partC.overlays.cancel")}</Button>
              </DialogClose>
              <DialogClose>
                <Button>{t("partC.overlays.save")}</Button>
              </DialogClose>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <Input label={t("partC.overlays.recipient")} defaultValue="Aïcha Mint Ahmed" />
            <Textarea label={t("partC.overlays.address")} rows={3} />
            <Select label={t("partC.overlays.city")} options={cities} />
          </div>
        </Dialog>
        <AlertDialog
          title={t("partC.overlays.blockTitle")}
          description={t("partC.overlays.blockText")}
          confirmLabel={t("partC.overlays.blockAction")}
          initialFocusRef={reasonRef}
          onConfirm={block}
          onOpenChange={(open) => {
            if (!open) setReasonError(null);
          }}
          trigger={<Button variant="danger">{t("partC.overlays.blockAction")}</Button>}
        >
          <Textarea
            ref={reasonRef}
            label={t("partC.overlays.reason")}
            required
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            error={reasonError ?? undefined}
          />
        </AlertDialog>
        <AlertDialog
          tone="neutral"
          title={t("partC.overlays.logoutTitle")}
          description={t("partC.overlays.logoutText")}
          confirmLabel={t("partC.overlays.logout")}
          onConfirm={() => toast.info(t("partC.overlays.loggedOut"))}
          trigger={<Button variant="ghost">{t("partC.overlays.logout")}</Button>}
        />
      </ShowcaseGroup>
      <ShowcaseGroup title={t("partC.overlays.drawers")}>
        <Drawer
          title={t("partC.overlays.cartTitle")}
          description={t("partC.overlays.cartText")}
          trigger={
            <Button variant="outline">
              <ShoppingBag aria-hidden="true" />
              {t("partC.overlays.openCart")}
            </Button>
          }
          footer={
            <DialogClose>
              <Button>{t("partC.overlays.checkout")}</Button>
            </DialogClose>
          }
        >
          <div className="flex min-h-[110dvh] flex-col justify-end gap-4">
            <p className="text-sm text-text-secondary">{t("partC.overlays.cartScroll")}</p>
            <Select label={t("partC.overlays.city")} options={cities} />
          </div>
        </Drawer>
      </ShowcaseGroup>
    </div>
  );
}
