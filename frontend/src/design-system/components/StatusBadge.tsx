import { cva } from "class-variance-authority";
import {
  BadgeCheck,
  Ban,
  CalendarClock,
  CalendarX,
  CircleCheck,
  CircleOff,
  CircleX,
  Clock,
  FilePen,
  Globe,
  Hourglass,
  type LucideIcon,
  PackageCheck,
  PenLine,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";
import {
  ORDER_STATUSES,
  type OrderStatus,
  PRODUCT_STATUSES,
  type ProductStatus,
  type ShopStatus,
  shopStatusEntry,
  type StatusEntry,
  type StatusLabelKey,
} from "@/shared/lib/status";

/**
 * Tonalités Oasis (09 §2.6). Le thème Registre remplace fond, texte et contour par ceux de sa
 * tonalité (`adminTone`, 09 §15 et §16) : classes `in-data-[space=admin]:` de `ADMIN_TONES`.
 */
const badgeStyles = cva(
  [
    "inline-flex w-fit max-w-full shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5",
    "text-xs font-semibold whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0",
    // Changement de statut : couleurs en fondu (09 §7.3).
    "transition-colors duration-(--duration-normal) ease-standard",
    // Puis une courte pulsation (`data-changed`), jamais au premier affichage. Coupée avec
    // « réduire les animations » et dans le Registre, qui n'autorise que les mouvements de 09 §22.
    "data-changed:animate-status-pulse motion-reduce:animate-none in-data-[space=admin]:animate-none",
    // Registre : rayon unique de 6 px, 12 px, graisse 600 (09 §20).
    "in-data-[space=admin]:rounded-md in-data-[space=admin]:px-2",
  ],
  {
    variants: {
      tone: {
        neutral: "border-transparent bg-neutral-soft text-neutral",
        "neutral-solid": "border-transparent bg-neutral text-surface",
        primary: "border-transparent bg-primary-soft text-primary",
        success: "border-transparent bg-success-soft text-success",
        "success-solid": "border-transparent bg-success text-surface",
        warning: "border-transparent bg-warning-soft text-warning",
        danger: "border-transparent bg-danger-soft text-danger",
        "danger-outline": "border-danger bg-surface text-danger",
      },
    },
  },
);

const ADMIN_TONES = {
  neutral:
    "in-data-[space=admin]:border-transparent in-data-[space=admin]:bg-neutral-soft in-data-[space=admin]:text-neutral",
  success:
    "in-data-[space=admin]:border-transparent in-data-[space=admin]:bg-success-soft in-data-[space=admin]:text-success",
  warning:
    "in-data-[space=admin]:border-transparent in-data-[space=admin]:bg-warning-soft in-data-[space=admin]:text-warning",
  danger:
    "in-data-[space=admin]:border-transparent in-data-[space=admin]:bg-danger-soft in-data-[space=admin]:text-danger",
} as const;

/** Icônes de 09 §2.6 (l'état « Expire dans N j » et « Indisponible » de 09 §16 en ajoutent deux). */
const ICONS: Record<StatusLabelKey, LucideIcon> = {
  "status.order.SUBMITTED": Clock,
  "status.order.CONFIRMED": BadgeCheck,
  "status.order.DELIVERED": PackageCheck,
  "status.order.REJECTED": CircleX,
  "status.shop.ONBOARDING": PenLine,
  "status.shop.PENDING": Hourglass,
  "status.shop.ACTIVE": CircleCheck,
  "status.shop.REJECTED": CircleX,
  "status.shop.EXPIRED": CalendarX,
  "status.shop.BLOCKED": Ban,
  "status.shop.expiring": CalendarClock,
  "status.product.DRAFT": FilePen,
  "status.product.PUBLISHED": Globe,
  "status.product.UNAVAILABLE": CircleOff,
};

export type StatusBadgeProps = { className?: string } & (
  | { kind: "order"; status: OrderStatus }
  | {
      kind: "shop";
      status: ShopStatus;
      /** `days_left` de l'API : une boutique active à 7 jours ou moins affiche « Expire dans N j ». */
      daysLeft?: number | null;
    }
  /** `UNAVAILABLE` : produit dont `is_available` vaut `false` (`productStatusOf`). */
  | { kind: "product"; status: ProductStatus }
);

function entryOf(props: StatusBadgeProps): StatusEntry {
  if (props.kind === "order") return ORDER_STATUSES[props.status];
  if (props.kind === "product") return PRODUCT_STATUSES[props.status];
  return shopStatusEntry(props.status, props.daysLeft);
}

/**
 * Pastille d'état d'une commande, d'une boutique ou d'un produit (09 §2.6, §16, §20) : couleur,
 * icône **et** libellé toujours visible ; la couleur n'est jamais le seul indice. Libellés et
 * tonalités viennent du dictionnaire commun (`src/shared/lib/status.ts`).
 */
export function StatusBadge(props: StatusBadgeProps) {
  const { t } = useTranslation();
  const entry = entryOf(props);
  const Icon = ICONS[entry.labelKey];
  const count = props.kind === "shop" ? (props.daysLeft ?? 0) : 0;
  // Nombre de changements d'état depuis le premier affichage : comparé pendant le rendu (sans
  // effet), il sert de `key` pour rejouer la pulsation à chaque nouveau changement.
  const [shownLabel, setShownLabel] = useState(entry.labelKey);
  const [changes, setChanges] = useState(0);
  if (shownLabel !== entry.labelKey) {
    setShownLabel(entry.labelKey);
    setChanges(changes + 1);
  }
  return (
    <span
      key={changes}
      data-changed={changes > 0 || undefined}
      data-status={props.status}
      data-tone={entry.tone}
      className={cn(
        badgeStyles({ tone: entry.tone }),
        ADMIN_TONES[entry.adminTone],
        props.className,
      )}
    >
      <Icon aria-hidden="true" strokeWidth={2} />
      <span className="truncate">{t(entry.labelKey, { count })}</span>
    </span>
  );
}
