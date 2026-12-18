import { useTranslation } from "react-i18next";
import { useMatches } from "react-router";

import { useDynamicTitleValue } from "./dynamicTitle";
import { isPageHandle } from "./page";

/**
 * Titre de la page affichée : celui qu'elle donne à partir de ses données (`useDynamicPageTitle`),
 * sinon le titre traduit de la route la plus profonde qui a un `handle`.
 */
export function usePageTitle(): string | null {
  const handle = useMatches()
    .map((match) => match.handle)
    .filter(isPageHandle)
    .at(-1);
  // `t` lié à l'espace de noms de la page : après un changement de langue, il attend le
  // chargement des traductions de cette langue, et sa nouvelle identité recalcule le titre.
  // Espace de noms et clé ne sont connus qu'à l'exécution (portés par la route) : ils sortent du
  // typage des clés ; une clé absente reste signalée par saveMissing (06 §4).
  const { t } = useTranslation((handle?.ns ?? "common") as "common");
  const dynamic = useDynamicTitleValue();
  if (dynamic) return dynamic;
  if (!handle) return null;
  return (t as unknown as (key: string) => string)(handle.title);
}
