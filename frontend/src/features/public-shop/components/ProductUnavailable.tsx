import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ErrorState } from "@/design-system/components/ErrorState";
import { ErrorProductUnavailableIllustration } from "@/design-system/illustrations/ErrorProductUnavailableIllustration";

/**
 * Produit introuvable ou devenu indisponible (03 §2.4) : l'API renvoie `404`. Message clair et,
 * selon le contexte, un retour vers la boutique ou la fermeture de la fenêtre.
 */
export function ProductUnavailable({ action }: { action?: ReactNode }) {
  const { t } = useTranslation("public-shop");
  return (
    <ErrorState
      illustration={<ErrorProductUnavailableIllustration />}
      title={t("product.unavailableTitle")}
      description={t("product.unavailableText")}
      action={action}
    />
  );
}
