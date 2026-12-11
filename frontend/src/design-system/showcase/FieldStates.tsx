import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** États montrés pour chaque champ de la partie B. */
const FIELD_STATES = ["empty", "filled", "error", "required", "disabled"] as const;
export type FieldState = (typeof FIELD_STATES)[number];

/**
 * Un champ dans ses cinq états, côte à côte : vide, rempli, en erreur, obligatoire, désactivé.
 * `render` reçoit l'état et le libellé à donner au champ (« Téléphone · rempli »).
 */
export function FieldStates({
  title,
  label,
  render,
}: {
  title: string;
  label: string;
  render: (state: FieldState, label: string) => ReactNode;
}) {
  const { t } = useTranslation("design");
  return (
    <div className="flex flex-col gap-3">
      <h4 className="text-sm font-medium text-muted">{title}</h4>
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {FIELD_STATES.map((state) => (
          <div key={state}>{render(state, `${label} · ${t(`partB.states.${state}`)}`)}</div>
        ))}
      </div>
    </div>
  );
}
