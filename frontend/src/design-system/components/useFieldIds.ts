import { useId } from "react";

/** Identifiants d'un champ et de ses textes liés (libellé, aide, erreur, compteur). */
export function useFieldIds(id?: string) {
  const generated = useId();
  const base = id ?? generated;
  return {
    id: base,
    labelId: `${base}-label`,
    hintId: `${base}-hint`,
    errorId: `${base}-error`,
    counterId: `${base}-counter`,
  };
}

export type FieldIds = ReturnType<typeof useFieldIds>;

/** Valeur d'`aria-describedby` : identifiants présents, séparés par des espaces. */
export function describedBy(...ids: unknown[]): string | undefined {
  const value = ids.filter((id): id is string => typeof id === "string" && id !== "").join(" ");
  return value === "" ? undefined : value;
}
