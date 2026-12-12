/**
 * Illustrations des états affichés par le paquet initial (coquilles, limites d'erreur) :
 * chargées à la demande pour rester hors de ce paquet (04 §5). La page introuvable et les pages
 * de compte, elles-mêmes chargées à la demande, importent leurs illustrations directement.
 */
import { lazyIllustration } from "@/design-system/illustrations/lazyIllustration";

export const offlineIllustration = lazyIllustration(() =>
  import("@/design-system/illustrations/ErrorOfflineIllustration").then(
    (module) => module.ErrorOfflineIllustration,
  ),
);

export const genericErrorIllustration = lazyIllustration(() =>
  import("@/design-system/illustrations/ErrorGenericIllustration").then(
    (module) => module.ErrorGenericIllustration,
  ),
);

export const notFoundIllustration = lazyIllustration(() =>
  import("@/design-system/illustrations/Error404Illustration").then(
    (module) => module.Error404Illustration,
  ),
);
