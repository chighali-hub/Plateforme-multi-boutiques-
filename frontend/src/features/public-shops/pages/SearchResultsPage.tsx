import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";

import { EmptyState } from "@/design-system/components/EmptyState";
import { EmptySearchIllustration } from "@/design-system/illustrations/EmptySearchIllustration";

import { SEARCH_MAX_LENGTH, SEARCH_MIN_LENGTH, usePublicShops } from "../api";
import { SearchBox } from "../components/SearchBox";
import { ShopResults } from "../components/ShopResults";

/**
 * Résultats de recherche `/recherche?q=` (03 §2.2) : même grille, triée par pertinence, avec un
 * rappel « Résultats pour « … » ». La recherche se fait dans la langue active (porté par le hook).
 */
export function SearchResultsPage() {
  const { t } = useTranslation("public-shops");
  const [params] = useSearchParams();
  const query = params.get("q") ?? "";
  // Adresse modifiée à la main : au-delà de la limite, l'API refuserait la recherche.
  const term = query.trim().slice(0, SEARCH_MAX_LENGTH);
  // Sous 2 caractères, l'API ignore la recherche et renvoie toutes les boutiques : aucune requête,
  // on invite seulement à saisir quelque chose.
  const searching = term.length >= SEARCH_MIN_LENGTH;
  const shops = usePublicShops(term, { enabled: searching });

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        {/* La clé remonte le champ quand l'URL change : il reflète la recherche en cours. */}
        <SearchBox key={query} defaultQuery={query} className="w-full max-w-2xl" />
        {searching && (
          <h1 className="text-xl font-semibold text-text">
            {t("search.resultsFor", { query: term })}
          </h1>
        )}
      </section>

      {searching ? (
        <ShopResults query={shops} searchTerm={term} />
      ) : (
        <EmptyState
          headingLevel={1}
          illustration={<EmptySearchIllustration />}
          title={t("search.promptTitle")}
          description={t("search.promptText")}
        />
      )}
    </div>
  );
}
