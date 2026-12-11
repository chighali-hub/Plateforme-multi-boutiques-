import { cva } from "class-variance-authority";
import { CalendarCheck, CalendarClock, CalendarX } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import type { components } from "@/shared/api/schema";
import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { formatNumber } from "@/shared/lib/format";

import { CARD_SURFACE } from "./Card";
import { DateTime } from "./DateTime";
import { ProgressBar } from "./ProgressBar";
import { WhatsAppButton } from "./WhatsAppButton";

export type Subscription = components["schemas"]["Subscription"];
export type SubscriptionLevel = Subscription["level"];

/** Jours représentés par une barre pleine (un mois de recharge). */
export const EXPIRY_SCALE_DAYS = 30;

/** Ton selon `subscription.level` (09 §9.2) : `OK` vert, `WARNING` or, `DANGER` rouge. */
const TONES = { OK: "success", WARNING: "warning", DANGER: "danger" } as const;
const ICONS = { OK: CalendarCheck, WARNING: CalendarClock, DANGER: CalendarX };

const iconStyles = cva("grid size-10 shrink-0 place-items-center rounded-full [&_svg]:size-5", {
  variants: {
    tone: {
      success: "bg-success-soft text-success",
      warning: "bg-warning-soft text-warning",
      danger: "bg-danger-soft text-danger",
    },
  },
});

const daysStyles = cva("text-sm font-semibold", {
  variants: {
    tone: { success: "text-success", warning: "text-warning", danger: "text-danger" },
  },
});

export interface ExpiryCardProps {
  /** `subscription` de `GET /shop/dashboard/`. */
  subscription: Subscription;
  className?: string;
}

/**
 * Carte d'expiration de l'espace boutique (09 §9.2) : date d'expiration en grand, jours
 * restants, barre de progression et phrase dont le ton suit `subscription.level`
 * (`OK` vert, `WARNING` or, `DANGER` rouge ; icône et texte, jamais la couleur seule). Bouton
 * « Recharger » qui ouvre WhatsApp avec le message pré-rempli de l'API ; tant que
 * l'administrateur n'a pas renseigné son numéro (`whatsapp_url` vide), une phrase le remplace.
 */
export function ExpiryCard({ subscription, className }: ExpiryCardProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const titleId = useId();
  const { level, days_left: daysLeft, expires_at: expiresAt } = subscription;
  const tone = TONES[level];
  const Icon = ICONS[level];
  const daysText = t("card.daysLeft", {
    count: daysLeft,
    formatted: formatNumber(daysLeft, language),
  });
  return (
    <section
      aria-labelledby={titleId}
      data-level={level}
      className={cn(CARD_SURFACE, "flex flex-col gap-4 p-5", className)}
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className={iconStyles({ tone })}>
          <Icon />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 id={titleId} className="text-sm font-medium text-text-secondary">
            {t("card.expiryTitle")}
          </h3>
          {expiresAt ? (
            <p className="flex flex-wrap items-baseline gap-x-2 text-text">
              <span className="text-sm text-text-secondary">{t("card.expiresOn")}</span>
              <DateTime value={expiresAt} format="long" className="text-2xl font-bold" />
            </p>
          ) : (
            <p className="text-lg font-semibold text-text">{t("card.noExpiry")}</p>
          )}
        </div>
      </div>
      {expiresAt && (
        <ProgressBar
          label={t("card.remaining")}
          value={Math.min(daysLeft, EXPIRY_SCALE_DAYS)}
          max={EXPIRY_SCALE_DAYS}
          valueText={daysText}
          tone={tone}
        />
      )}
      <p className={daysStyles({ tone })}>{t(`card.level.${level}`)}</p>
      {subscription.whatsapp_url ? (
        <WhatsAppButton
          href={subscription.whatsapp_url}
          variant={level === "OK" ? "outline" : "primary"}
          className="w-full sm:w-fit"
        >
          {t("card.recharge")}
        </WhatsAppButton>
      ) : (
        <p className="text-sm text-text-secondary">{t("card.rechargeUnavailable")}</p>
      )}
    </section>
  );
}
