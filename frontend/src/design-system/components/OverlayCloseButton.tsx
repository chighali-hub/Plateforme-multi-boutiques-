import { Close } from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { buttonVariants } from "./buttonVariants";

/** Bouton « Fermer » en haut, côté fin, d'une fenêtre ou d'un tiroir. */
export function OverlayCloseButton({ label }: { label?: string }) {
  const { t } = useTranslation();
  const name = label ?? t("overlay.close");
  return (
    <Close
      aria-label={name}
      title={name}
      className={buttonVariants({
        variant: "ghost",
        size: "icon",
        className: "absolute end-3 top-3",
      })}
    >
      <X aria-hidden="true" />
    </Close>
  );
}
