import { cva } from "class-variance-authority";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

export type BannerTone = "info" | "success" | "warning" | "danger";

const bannerStyles = cva(
  "flex flex-col gap-3 rounded-lg border p-4 text-text animate-banner-in sm:flex-row sm:items-center",
  {
    variants: {
      tone: {
        info: "border-border bg-neutral-soft",
        success: "border-border bg-success-soft",
        warning: "border-border bg-warning-soft",
        danger: "border-border bg-danger-soft",
      },
    },
  },
);

const ICONS = { info: Info, success: CircleCheck, warning: TriangleAlert, danger: CircleAlert };
const ICON_COLORS = {
  info: "text-primary",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
} as const;

export interface BannerProps {
  tone?: BannerTone;
  title: ReactNode;
  children?: ReactNode;
  /** Action liée (« Recharger », « Compléter mon dossier ») : un `Button` ou un lien. */
  action?: ReactNode;
  /**
   * Annonce le bandeau quand il apparaît pendant la visite (`role="status"`, `alert` en danger).
   * Inutile pour un bandeau présent dès l'affichage de la page.
   */
  announce?: boolean;
  className?: string;
}

/**
 * Bandeau d'information dans la page (09 §9.1 : expiration proche, compte en attente, compte
 * refusé). Icône et texte : la couleur n'est jamais seule porteuse du sens. Glisse depuis le
 * haut à l'apparition (320 ms, 09 §7.3). Non fermable : 09 ne le prévoit pas, et ces bandeaux
 * restent tant que la situation dure.
 */
export function Banner({
  tone = "info",
  title,
  children,
  action,
  announce = false,
  className,
}: BannerProps) {
  const Icon = ICONS[tone];
  const role = announce ? (tone === "danger" ? "alert" : "status") : undefined;
  return (
    <div role={role} data-tone={tone} className={cn(bannerStyles({ tone }), className)}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Icon aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", ICON_COLORS[tone])} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-sm font-semibold">{title}</p>
          {children && <div className="text-sm text-text-secondary">{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0 ps-8 sm:ps-0">{action}</div>}
    </div>
  );
}
