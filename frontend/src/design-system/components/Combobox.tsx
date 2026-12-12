import { Check, ChevronDown } from "lucide-react";
import { type ComponentProps, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/shared/lib/cn";
import { mergeRefs } from "@/shared/lib/refs";

import { Field, type FieldTextProps } from "./Field";
import { FIELD_CONTROL, FIELD_FRAME, FIELD_HEIGHT } from "./fieldStyles";
import { describedBy, useFieldIds } from "./useFieldIds";

export interface ComboboxOption {
  value: string;
  label: string;
}

export interface ComboboxProps
  extends
    Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "type" | "role" | "size">,
    FieldTextProps {
  options: readonly ComboboxOption[];
  /** Valeur de l'option choisie (`""` : aucune). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Texte quand le filtre ne trouve rien (par défaut « Aucun résultat »). */
  emptyText?: string;
  className?: string;
}

/** Comparaison sans casse ni accents (« Nouadhibou » trouvé par « nouadh », « é » par « e »). */
function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
}

/**
 * Liste avec recherche (09 §9.1), selon le motif « combobox » d'ARIA 1.2 : on tape pour
 * filtrer, Flèche bas ouvre et parcourt, Entrée choisit, Échap ferme puis efface la saisie.
 * L'option active est annoncée par `aria-activedescendant` (le focus reste dans le champ). Un
 * champ caché porte `name` et la valeur choisie. Radix UI ne fournit pas ce composant.
 */
export function Combobox({
  label,
  hint,
  error,
  required,
  options,
  name,
  value,
  defaultValue = "",
  onValueChange,
  emptyText,
  placeholder,
  disabled,
  id,
  ref,
  className,
  onBlur,
  "aria-describedby": extraDescribedBy,
  ...props
}: ComboboxProps) {
  const { t } = useTranslation();
  const ids = useFieldIds(id);
  const listboxId = `${ids.id}-listbox`;
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [chosen, setChosen] = useState(defaultValue);
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const current = value ?? chosen;
  const selected = options.find((option) => option.value === current);
  const shown =
    query === null ? options : options.filter((o) => fold(o.label).includes(fold(query)));
  const activeOption = open && active >= 0 ? shown[active] : undefined;
  const optionId = (index: number) => `${ids.id}-option-${index}`;

  // L'option active reste visible quand on parcourt une longue liste au clavier.
  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current?.querySelector(`#${CSS.escape(optionId(active))}`)?.scrollIntoView({
      block: "nearest",
    });
  });

  // Échap, liste ouverte : ferme seulement la liste. Une fenêtre de Radix UI écoute Échap sur
  // `document` en capture, avant le champ : l'événement est donc arrêté plus haut, sur `window`.
  useEffect(() => {
    if (!open) return;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.target !== inputRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setActive(-1);
      setQuery(null);
    };
    window.addEventListener("keydown", onEscape, { capture: true });
    return () => window.removeEventListener("keydown", onEscape, { capture: true });
  }, [open]);

  const close = () => {
    setOpen(false);
    setActive(-1);
    setQuery(null);
  };
  const choose = (option: ComboboxOption) => {
    setChosen(option.value);
    onValueChange?.(option.value);
    close();
  };
  const openAt = (index: number) => {
    setOpen(true);
    setActive(index);
  };
  const move = (step: 1 | -1) => {
    if (!open) {
      openAt(
        step === 1 ? Math.max(0, shown.indexOf(selected as ComboboxOption)) : shown.length - 1,
      );
      return;
    }
    if (shown.length === 0) return;
    setActive((index) => (index + step + shown.length) % shown.length);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (event.altKey) setOpen(true);
        else move(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        move(-1);
        break;
      case "Enter":
        if (open && activeOption) {
          event.preventDefault();
          choose(activeOption);
        }
        break;
      case "Escape":
        // Liste fermée (ouverte : voir `onEscape`). Si une fenêtre a déjà pris Échap pour se
        // fermer, le choix n'est pas effacé.
        if (current !== "" && !event.defaultPrevented) {
          event.preventDefault();
          setChosen("");
          onValueChange?.("");
        }
        break;
      default:
        break;
    }
    props.onKeyDown?.(event);
  };

  return (
    <Field
      ids={ids}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <div className="relative">
        <div className={cn(FIELD_FRAME, FIELD_HEIGHT, "pe-1")}>
          <input
            {...props}
            ref={mergeRefs(ref, inputRef)}
            id={ids.id}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeOption ? optionId(active) : undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(
              hint && ids.hintId,
              error && ids.errorId,
              extraDescribedBy,
            )}
            autoComplete="off"
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            value={query ?? selected?.label ?? ""}
            onChange={(event) => {
              setQuery(event.target.value);
              openAt(0);
            }}
            onKeyDown={onKeyDown}
            onBlur={(event) => {
              // Saisie exacte d'un libellé : l'option est choisie ; sinon retour au choix précédent.
              const typed = query === null ? null : fold(query.trim());
              const match = options.find((option) => fold(option.label) === typed);
              if (match) choose(match);
              else close();
              onBlur?.(event);
            }}
            className={cn(FIELD_CONTROL, "h-full")}
          />
          <button
            type="button"
            tabIndex={-1}
            aria-label={t("field.showOptions")}
            aria-controls={listboxId}
            aria-expanded={open}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (open) close();
              else openAt(-1);
              inputRef.current?.focus();
            }}
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-sm text-muted disabled:cursor-not-allowed sm:size-8"
          >
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-4 transition-transform duration-(--duration-fast)",
                open && "rotate-180",
              )}
            />
          </button>
        </div>
        <div
          hidden={!open}
          className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-md border border-border bg-surface-raised text-text shadow-lg"
        >
          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-labelledby={ids.labelId}
            className={cn("max-h-60 overflow-y-auto p-1", shown.length === 0 && "hidden")}
          >
            {shown.map((option, index) => (
              // Le clavier est géré par le champ (motif ARIA : le focus ne quitte pas le champ).
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={option.value === current}
                data-active={index === active ? "" : undefined}
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => setActive(index)}
                onClick={() => choose(option)}
                className="relative flex min-h-11 cursor-pointer items-center rounded-sm ps-8 pe-3 text-base data-active:bg-primary-soft sm:min-h-9 sm:text-sm"
              >
                {option.value === current && (
                  <Check aria-hidden="true" className="absolute start-2 size-4 text-primary" />
                )}
                {option.label}
              </li>
            ))}
          </ul>
          {open && shown.length === 0 && (
            <p role="status" className="px-3 py-2 text-sm text-muted">
              {emptyText ?? t("field.noResults")}
            </p>
          )}
        </div>
        {name && <input type="hidden" name={name} value={current} />}
      </div>
    </Field>
  );
}
