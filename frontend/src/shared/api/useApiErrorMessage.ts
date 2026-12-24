import { useTranslation } from "react-i18next";

import { toApiError } from "./errors";

/**
 * Message traduit d'une erreur de l'API (espace de noms `errors`, 07 §5), avec les `details`
 * interpolés (« Essais restants : 3 », « Réessayez dans 30 s »). Un code sans traduction donne le
 * message générique : jamais de texte technique à l'écran.
 */
export function useApiErrorMessage(): (error: unknown) => string {
  const { t, i18n } = useTranslation("errors");
  // Le code n'est connu qu'à l'exécution : il sort du typage des clés.
  const translate = t as unknown as (key: string, options?: Record<string, unknown>) => string;
  return (error) => {
    const { code, details } = toApiError(error);
    const key = i18n.exists(code, { ns: "errors" }) ? code : "SERVER_ERROR";
    return translate(key, details);
  };
}
