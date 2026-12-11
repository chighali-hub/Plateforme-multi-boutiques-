import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";

import type { ToastTone } from "./toast";

const ICONS = { success: CircleCheck, info: Info, warning: TriangleAlert, error: CircleAlert };
const ICON_COLORS = {
  success: "text-success",
  info: "text-primary",
  warning: "text-warning",
  error: "text-danger",
} as const;

/**
 * Contenu d'une notification : icône de la tonalité, titre, description, bouton de fermeture.
 * Annoncée aux lecteurs d'écran : `role="status"`, ou `role="alert"` pour une erreur (10 §5).
 */
export function ToastCard({
  tone,
  title,
  description,
  onClose,
}: {
  tone: ToastTone;
  title: ReactNode;
  description?: ReactNode;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const Icon = ICONS[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      data-tone={tone}
      className="flex w-(--width) max-w-[calc(100vw-2rem)] items-start gap-3 rounded-lg border border-border bg-surface-raised p-4 text-text shadow-lg"
    >
      <Icon aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", ICON_COLORS[tone])} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-semibold">
          <span className="sr-only">{t(`toast.${tone}`)} : </span>
          {title}
        </p>
        {description && <p className="text-sm text-text-secondary">{description}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={t("toast.close")}
        title={t("toast.close")}
        className="-me-1.5 -mt-1.5 grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-muted hover:bg-surface-sunken hover:text-text"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
