import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { formatNumber } from "@/shared/lib/format";

import { buttonVariants, DIRECTIONAL_ICON } from "./buttonVariants";
import { type PageInfo, pageCount, visiblePages } from "./pageRange";

export interface PaginationProps {
  /** Page courante, à partir de 1. */
  page: number;
  pageSize: number;
  /** Réponse de l'API (`count`, `next`, `previous`) : `next` / `previous` à `null` désactivent. */
  data: PageInfo;
  onPageChange: (page: number) => void;
  className?: string;
}

/**
 * Pagination numérotée (09 §18.1, 07 §6) : « 1 à 20 sur 69 », précédente / suivante, numéros
 * avec coupures. La page courante est annoncée (`aria-current="page"`). Chiffres latins ;
 * flèches retournées en arabe.
 */
export function Pagination({ page, pageSize, data, onPageChange, className }: PaginationProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const total = pageCount(data.count, pageSize);
  const from = data.count === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(data.count, page * pageSize);
  const number = (value: number) => formatNumber(value, language);
  const hasPrevious = data.previous !== null && page > 1;
  const hasNext = data.next !== null && page < total;
  const step = buttonVariants({ variant: "outline", size: "icon" });

  return (
    <nav
      aria-label={t("pagination.label")}
      className={cn("flex flex-col items-center gap-3 sm:flex-row sm:justify-between", className)}
    >
      <p className="text-sm text-text-secondary tabular-nums">
        {data.count === 0
          ? t("pagination.empty")
          : t("pagination.range", {
              from: number(from),
              to: number(to),
              count: number(data.count),
            })}
      </p>
      <ul className="flex items-center gap-1">
        <li>
          <button
            type="button"
            className={step}
            disabled={!hasPrevious}
            aria-label={t("pagination.previous")}
            title={t("pagination.previous")}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft aria-hidden="true" className={DIRECTIONAL_ICON} />
          </button>
        </li>
        {visiblePages(page, total).map((value, index) =>
          value === null ? (
            <li key={`gap-${index}`} aria-hidden="true" className="hidden px-1 text-muted sm:block">
              …
            </li>
          ) : (
            <li key={value} className="hidden sm:block">
              <button
                type="button"
                aria-current={value === page ? "page" : undefined}
                aria-label={t("pagination.page", { page: number(value) })}
                onClick={() => onPageChange(value)}
                className={buttonVariants({
                  variant: value === page ? "primary" : "ghost",
                  size: "icon",
                  className: "tabular-nums",
                })}
              >
                {number(value)}
              </button>
            </li>
          ),
        )}
        <li className="px-2 text-sm text-text-secondary tabular-nums sm:hidden">
          {number(page)} / {number(total)}
        </li>
        <li>
          <button
            type="button"
            className={step}
            disabled={!hasNext}
            aria-label={t("pagination.next")}
            title={t("pagination.next")}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight aria-hidden="true" className={DIRECTIONAL_ICON} />
          </button>
        </li>
      </ul>
    </nav>
  );
}
