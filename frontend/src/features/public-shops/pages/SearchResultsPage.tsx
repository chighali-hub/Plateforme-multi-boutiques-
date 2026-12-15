import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";

import { EmptyState } from "@/design-system/components/EmptyState";
import { EmptySearchIllustration } from "@/design-system/illustrations/EmptySearchIllustration";

import { usePublicShops } from "../api";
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
  const term = query.trim();
  // Sans terme de recherche, aucune requête : on invite seulement à saisir quelque chose.
  const shops = usePublicShops(term, { enabled: term.length > 0 });

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        {/* La clé remonte le champ quand l'URL change : il reflète la recherche en cours. */}
        <SearchBox key={query} defaultQuery={query} className="w-full max-w-2xl" />
        {term && (
          <h1 className="text-xl font-semibold text-text">
            {t("search.resultsFor", { query: term })}
          </h1>
        )}
      </section>

      {term ? (
        <ShopResults query={shops} variant="search" />
      ) : (
        <EmptyState
          illustration={<EmptySearchIllustration />}
          title={t("search.promptTitle")}
          description={t("search.promptText")}
        />
      )}
    </div>
  );
}
