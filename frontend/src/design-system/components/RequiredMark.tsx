import { useTranslation } from "react-i18next";

/**
 * Mention « obligatoire » après un libellé. Masquée aux lecteurs d'écran : l'attribut natif
 * `required` du champ l'annonce déjà (pas de double lecture).
 */
export function RequiredMark() {
  const { t } = useTranslation();
  return (
    <span aria-hidden="true" className="ms-1.5 text-xs font-normal text-muted">
      ({t("field.required")})
    </span>
  );
}
