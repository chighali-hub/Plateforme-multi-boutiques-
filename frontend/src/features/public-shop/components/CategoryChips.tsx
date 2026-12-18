import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { formatNumber } from "@/shared/lib/format";

import { withCategory } from "../filters";
import type { PublicCategory } from "../types";

interface CategoryChipsProps {
  categories: PublicCategory[];
  hasUncategorized: boolean;
  selected: { category?: number; uncategorized?: boolean };
  /** Vrai quand les couleurs de la boutique s'appliquent (puce active en couleur d'accent). */
  custom: boolean;
}

/**
 * Puces de catégories défilantes (03 §2.3) : « Tous », chaque catégorie avec son nombre de
 * produits, et « Sans catégorie » s'il y a lieu. Ce sont des liens qui écrivent le filtre dans
 * l'URL en gardant les autres filtres ; le filtre est donc partageable et conservé au retour
 * arrière. La puce active est annoncée (`aria-current`). N'est affiché que si la boutique a
 * plusieurs catégories (décidé par le parent).
 */
export function CategoryChips({
  categories,
  hasUncategorized,
  selected,
  custom,
}: CategoryChipsProps) {
  const { t } = useTranslation("public-shop");
  const language = useLanguage();
  const [params] = useSearchParams();

  const base =
    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
  const activeClass = custom
    ? "bg-(--shop-accent) text-(--shop-accent-ink)"
    : "bg-primary text-primary-fg";
  const idleClass =
    "border border-border bg-surface text-text-secondary hover:bg-surface-sunken hover:text-text";

  const allActive = selected.category === undefined && !selected.uncategorized;
  const to = (selection: { category?: number; uncategorized?: boolean }) => ({
    search: withCategory(params, selection).toString(),
  });

  return (
    <nav aria-label={t("categories.label")}>
      <ul className="flex gap-2 overflow-x-auto pb-1">
        <li>
          <Link
            to={to({})}
            aria-current={allActive ? "true" : undefined}
            className={cn(base, allActive ? activeClass : idleClass)}
          >
            {t("categories.all")}
          </Link>
        </li>
        {categories.map((category) => {
          const active = selected.category === category.id;
          return (
            <li key={category.id}>
              <Link
                to={to({ category: category.id })}
                aria-current={active ? "true" : undefined}
                className={cn(base, active ? activeClass : idleClass)}
              >
                <span>{category.name}</span>
                <span className={cn("text-xs tabular-nums", active ? "opacity-80" : "text-muted")}>
                  {formatNumber(category.products_count, language)}
                </span>
              </Link>
            </li>
          );
        })}
        {hasUncategorized && (
          <li>
            <Link
              to={to({ uncategorized: true })}
              aria-current={selected.uncategorized ? "true" : undefined}
              className={cn(base, selected.uncategorized ? activeClass : idleClass)}
            >
              {t("categories.uncategorized")}
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
