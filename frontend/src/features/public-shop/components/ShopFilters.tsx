import { RotateCcw, Search } from "lucide-react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";

import { Button } from "@/design-system/components/Button";
import { InlineError } from "@/design-system/components/InlineError";
import { Input } from "@/design-system/components/Input";
import { PriceInput } from "@/design-system/components/PriceInput";
import { Select, type SelectOption } from "@/design-system/components/Select";
import { useLanguage } from "@/shared/i18n";
import { formatNumber } from "@/shared/lib/format";

import {
  clearFilters,
  SEARCH_MIN_LENGTH,
  ORDERINGS,
  type Ordering,
  PARAM,
  parseShopFilters,
  withParams,
} from "../filters";

/** Chaîne non vide d'un champ de `FormData`, sinon `null` (pour retirer le paramètre). */
function fieldValue(data: FormData, name: string): string | null {
  const value = data.get(name);
  const text = typeof value === "string" ? value.trim() : "";
  return text === "" ? null : text;
}

export interface ShopFiltersProps {
  /** Message d'erreur `400` d'un filtre de prix (`min_price > max_price`…), affiché sous les champs. */
  priceError?: string;
  /** Bornes réelles des produits (`price_range`) : indiquées dans les champs de prix vides. */
  priceRange?: { min: number; max: number } | null;
}

/**
 * Barre de filtres d'une boutique (03 §2.3) : recherche dans la boutique, prix min / max et tri,
 * **tous écrits dans l'URL** (partageables, conservés au retour arrière). La recherche et les prix
 * s'appliquent au formulaire (Entrée ou « Appliquer »), le tri immédiatement. Un filtre de prix
 * invalide fait répondre l'API en `400` : le message s'affiche sous les champs.
 */
export function ShopFilters({ priceError, priceRange }: ShopFiltersProps) {
  const { t } = useTranslation("public-shop");
  const language = useLanguage();
  const [params, setParams] = useSearchParams();
  const filters = parseShopFilters(params);

  const urlSearch = params.get(PARAM.search) ?? "";
  const urlMin = params.get(PARAM.minPrice) ?? "";
  const urlMax = params.get(PARAM.maxPrice) ?? "";

  const searching = filters.search !== undefined;
  // Un seul caractère : l'API ignorerait la recherche ; on le dit au lieu de tout afficher.
  const searchTooShort = urlSearch.trim().length > 0 && !searching;
  // Indication seulement (texte grisé) : les champs restent vides et ne filtrent rien (03 §2.3).
  const minHint = priceRange ? formatNumber(priceRange.min, language) : undefined;
  const maxHint = priceRange ? formatNumber(priceRange.max, language) : undefined;
  // Radix Select interdit une valeur vide : « pertinence » (tri par défaut avec recherche, donc
  // aucun paramètre `ordering`) porte le sentinelle « relevance ».
  const RELEVANCE = "relevance";
  const orderingValue = filters.ordering ?? (searching ? RELEVANCE : "-published_at");
  const orderingOptions: SelectOption[] = [
    ...(searching ? [{ value: RELEVANCE, label: t("filters.sort.relevance") }] : []),
    { value: "-published_at", label: t("filters.sort.recent") },
    { value: "price", label: t("filters.sort.priceAsc") },
    { value: "-price", label: t("filters.sort.priceDesc") },
  ];

  function applyForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setParams((prev) =>
      withParams(prev, {
        [PARAM.search]: fieldValue(data, PARAM.search),
        [PARAM.minPrice]: fieldValue(data, PARAM.minPrice),
        [PARAM.maxPrice]: fieldValue(data, PARAM.maxPrice),
      }),
    );
  }

  function changeOrdering(value: string) {
    const ordering = (ORDERINGS as readonly string[]).includes(value) ? (value as Ordering) : null;
    // « Pertinence » et, hors recherche, « Plus récents » (défaut de l'API) : pas de paramètre.
    const next = !searching && ordering === "-published_at" ? null : ordering;
    setParams((prev) => withParams(prev, { [PARAM.ordering]: next }));
  }

  function reset() {
    setParams((prev) => clearFilters(prev));
  }

  const active =
    filters.category !== undefined ||
    filters.uncategorized === true ||
    searching ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    filters.ordering !== undefined;

  return (
    <section
      aria-label={t("filters.label")}
      className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4"
    >
      {/* `key` : le formulaire reflète l'URL, y compris après un retour arrière. */}
      <form
        key={`${urlSearch}|${urlMin}|${urlMax}`}
        onSubmit={applyForm}
        className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <Input
          name={PARAM.search}
          type="search"
          defaultValue={urlSearch}
          label={t("filters.search.label")}
          placeholder={t("filters.search.placeholder")}
          startAddon={<Search aria-hidden="true" className="size-4 shrink-0 text-muted" />}
          className="min-w-0 basis-full sm:flex-1 sm:basis-56"
          maxLength={100}
          error={
            searchTooShort ? t("filters.search.tooShort", { min: SEARCH_MIN_LENGTH }) : undefined
          }
        />
        <PriceInput
          name={PARAM.minPrice}
          defaultValue={urlMin}
          min={0}
          placeholder={minHint}
          label={t("filters.price.min")}
          className="basis-full sm:w-32 sm:basis-auto"
        />
        <PriceInput
          name={PARAM.maxPrice}
          defaultValue={urlMax}
          min={0}
          placeholder={maxHint}
          label={t("filters.price.max")}
          className="basis-full sm:w-32 sm:basis-auto"
        />
        <Button type="submit" variant="outline">
          {t("filters.apply")}
        </Button>
      </form>

      {priceError && <InlineError>{priceError}</InlineError>}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <Select
          label={t("filters.sort.label")}
          options={orderingOptions}
          value={orderingValue}
          onValueChange={changeOrdering}
          className="w-full sm:w-56"
        />
        {active && (
          <Button variant="ghost" size="sm" onClick={reset}>
            <RotateCcw aria-hidden="true" />
            {t("filters.reset")}
          </Button>
        )}
      </div>
    </section>
  );
}
