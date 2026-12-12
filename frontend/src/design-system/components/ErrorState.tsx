import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "./Button";
import { type StateHeadingLevel, StatePanel } from "./StatePanel";

export interface ErrorStateProps {
  /** Illustration de 10 §3.2 (`<ErrorGenericIllustration />`…), décorative. */
  illustration?: ReactNode;
  /** Par défaut : « Une erreur est survenue » (`error-generic`, 10 §3.2). */
  title?: ReactNode;
  /** Par défaut : « Ce n'est pas de votre faute. Réessayez dans un instant. » */
  description?: ReactNode;
  /** Affiche le bouton « Réessayer », qui appelle cette fonction. */
  onRetry?: () => void;
  /** Action à la place de « Réessayer » (« Retour à l'accueil »…). */
  action?: ReactNode;
  /** Lien d'aide (facultatif), après l'action. */
  helpLink?: ReactNode;
  headingLevel?: StateHeadingLevel;
  /** Annonce l'erreur (`role="alert"`) quand elle apparaît pendant la visite. */
  announce?: boolean;
  className?: string;
}

/**
 * Requête échouée, page introuvable, hors connexion (10 §2) : ce qui s'est passé et quoi faire,
 * jamais de message technique (« Error 500 », pile d'appels).
 */
export function ErrorState({
  illustration,
  title,
  description,
  onRetry,
  action,
  helpLink,
  headingLevel,
  announce = false,
  className,
}: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <StatePanel
      illustration={illustration}
      title={title ?? t("states.generic.title")}
      description={description ?? t("states.generic.text")}
      headingLevel={headingLevel}
      role={announce ? "alert" : undefined}
      className={className}
    >
      {action ??
        (onRetry ? (
          <Button onClick={onRetry}>
            <RotateCcw aria-hidden="true" />
            {t("states.retry")}
          </Button>
        ) : null)}
      {helpLink}
    </StatePanel>
  );
}
