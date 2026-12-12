import { type ComponentType, lazy, Suspense } from "react";

import type { IllustrationProps } from "./IllustrationSvg";

type Loader = () => Promise<ComponentType<IllustrationProps>>;

/**
 * Illustration chargée à la demande, pour les états affichés par des modules du paquet initial
 * (coquilles, limite d'erreur) : l'illustration reste hors de ce paquet (04 §5, budget). Rien
 * ne s'affiche pendant le chargement, ni si le module ne peut pas être chargé (réseau coupé,
 * nouveau déploiement) : le texte de l'état suffit. `preload` la télécharge à l'avance, par
 * exemple pour que l'état « hors connexion » ait la sienne une fois le réseau perdu.
 */
export function lazyIllustration(load: Loader) {
  const Lazy = lazy((): Promise<{ default: ComponentType<IllustrationProps> }> =>
    load().then(
      (Component) => ({ default: Component }),
      () => ({ default: () => null }),
    ),
  );
  function LazyIllustration(props: IllustrationProps) {
    return (
      <Suspense fallback={null}>
        <Lazy {...props} />
      </Suspense>
    );
  }
  return {
    Illustration: LazyIllustration,
    preload: () =>
      load().then(
        () => undefined,
        () => undefined,
      ),
  };
}
