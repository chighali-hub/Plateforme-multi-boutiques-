import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { cn } from "@/shared/lib/cn";

import { DIRECTIONAL_ICON } from "./buttonVariants";

export interface BreadcrumbItem {
  label: string;
  /** Chemin du lien ; absent pour la page courante (dernier élément). */
  to?: string;
}

/**
 * Fil d'Ariane (09 §9.1, barre du haut des dashboards) : `nav` nommé, liste ordonnée, page
 * courante annoncée (`aria-current="page"`). Le séparateur suit le sens de lecture (chevron
 * retourné en arabe) et n'est pas lu.
 */
export function Breadcrumb({
  items,
  className,
}: {
  items: readonly BreadcrumbItem[];
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("breadcrumb.label")} className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${index}-${item.label}`} className="flex min-w-0 items-center gap-1.5">
              {item.to && !last ? (
                <Link
                  to={item.to}
                  className="truncate rounded-sm text-text-secondary underline-offset-4 hover:text-text hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={cn("truncate", last ? "font-medium text-text" : "text-text-secondary")}
                >
                  {item.label}
                </span>
              )}
              {!last && (
                <ChevronRight
                  aria-hidden="true"
                  className={cn("size-4 shrink-0 text-muted", DIRECTIONAL_ICON)}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
