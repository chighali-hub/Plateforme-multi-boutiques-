import { isRouteErrorResponse, useRouteError } from "react-router";

import { ErrorState } from "@/design-system/components/ErrorState";

import { genericErrorIllustration } from "./lazyIllustrations";
import { NotFoundState } from "./NotFoundState";

const GenericErrorIllustration = genericErrorIllustration.Illustration;

/** Recharge la page : nouveau départ, code à jour (un module manquant après un déploiement…). */
function reload() {
  window.location.reload();
}

/**
 * Erreur dans une page (rendu, chargement à la demande) : état d'erreur dans la coquille de
 * l'espace, jamais d'écran blanc ni de pile d'appels (10 §3.2, `error-generic`). Le détail
 * technique reste dans la console du navigateur, où React le signale.
 */
export function RouteErrorBoundary() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundState />;
  return (
    <ErrorState headingLevel={1} illustration={<GenericErrorIllustration />} onRetry={reload} />
  );
}
