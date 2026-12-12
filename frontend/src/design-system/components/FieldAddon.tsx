import type { ReactNode } from "react";

/** Texte fixe dans le cadre d'un champ (« +222 », « MRU ») : lu avec l'aide, pas répété. */
export function FieldAddon({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className="shrink-0 text-sm text-muted select-none">
      {children}
    </span>
  );
}
