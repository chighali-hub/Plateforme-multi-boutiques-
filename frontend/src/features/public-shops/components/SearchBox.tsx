import { Search } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { cn } from "@/shared/lib/cn";

import { SEARCH_MAX_LENGTH, SEARCH_MIN_LENGTH, useShopSuggestions } from "../api";

/** Attente après la dernière touche avant d'interroger les suggestions (03 §2.1). */
const DEBOUNCE_MS = 250;

/** Valeur retardée de `value` : ne change que `delay` ms après la dernière modification. */
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export interface SearchBoxProps {
  /** Texte initial (recherche en cours sur la page de résultats). */
  defaultQuery?: string;
  className?: string;
}

/**
 * Barre de recherche des boutiques (03 §2.1) : un combobox ARIA. Pendant la frappe (après
 * {@link SEARCH_MIN_LENGTH} caractères et {@link DEBOUNCE_MS} ms), une liste de suggestions
 * s'ouvre ; les flèches la parcourent (`aria-activedescendant`, sans déplacer le focus), Entrée
 * ouvre la boutique active ou, à défaut, lance la recherche, Échap referme. Valider le formulaire
 * mène à `/recherche?q=`, choisir une suggestion mène à la boutique.
 */
export function SearchBox({ defaultQuery = "", className }: SearchBoxProps) {
  const { t } = useTranslation("public-shops");
  const navigate = useNavigate();
  const [query, setQuery] = useState(defaultQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const listId = useId();
  const optionId = (index: number) => `${listId}-option-${index}`;

  const debounced = useDebouncedValue(query.trim(), DEBOUNCE_MS);
  // On n'interroge les suggestions que quand le champ est ouvert : la page de résultats, dont le
  // champ est prérempli mais fermé, ne lance aucune requête de suggestion inutile.
  const { data: suggestions = [] } = useShopSuggestions(open ? debounced : "");
  const hasActive = activeIndex >= 0 && activeIndex < suggestions.length;
  const showList = open && debounced.length >= SEARCH_MIN_LENGTH && suggestions.length > 0;

  function close() {
    setOpen(false);
    setActiveIndex(-1);
  }

  function submitSearch() {
    const trimmed = query.trim();
    close();
    if (trimmed) navigate(`/recherche?q=${encodeURIComponent(trimmed)}`);
  }

  function goToShop(slug: string) {
    close();
    navigate(`/boutiques/${slug}`);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!showList) return; // Entrée laisse le formulaire se soumettre (recherche).
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % suggestions.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
        break;
      case "Enter": {
        const active = suggestions[activeIndex];
        if (active) {
          event.preventDefault();
          goToShop(active.slug);
        }
        break;
      }
      case "Escape":
        event.preventDefault();
        close();
        break;
    }
  }

  return (
    <div className={cn("relative", className)}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          submitSearch();
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-4 text-text-secondary"
        >
          <Search className="size-5" />
        </span>
        <input
          type="search"
          role="combobox"
          autoComplete="off"
          maxLength={SEARCH_MAX_LENGTH}
          aria-label={t("search.label")}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && hasActive ? optionId(activeIndex) : undefined}
          placeholder={t("search.placeholder")}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            // La frappe (qui fera changer les suggestions) annule l'élément actif.
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKeyDown}
          className={cn(
            "h-12 w-full rounded-xl border border-border-input bg-surface ps-12 pe-4 text-base text-text",
            "placeholder:text-text-secondary",
            "focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        />
      </form>
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={t("search.suggestions")}
          className="absolute start-0 end-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lg"
        >
          {suggestions.map((shop, index) => (
            <li
              key={shop.slug}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              // Pointer plutôt que clic : garde le focus sur le champ (pas de fermeture avant le choix).
              onMouseDown={(event) => {
                event.preventDefault();
                if (event.button === 0) goToShop(shop.slug); // Clic gauche ou toucher seulement.
              }}
              onMouseEnter={() => setActiveIndex(index)}
              className={cn(
                "flex cursor-pointer items-center gap-3 px-4 py-2 text-text",
                index === activeIndex && "bg-primary-soft",
              )}
            >
              <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-sunken text-sm font-semibold text-text-secondary">
                {shop.logo_url ? (
                  <img
                    src={shop.logo_url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-contain p-0.5"
                  />
                ) : (
                  <span aria-hidden="true">{shop.name.trim().charAt(0).toUpperCase()}</span>
                )}
              </span>
              <span className="truncate">{shop.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
