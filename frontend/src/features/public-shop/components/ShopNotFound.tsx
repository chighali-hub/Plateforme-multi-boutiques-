import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { buttonVariants } from "@/design-system/components/buttonVariants";
import { ErrorState } from "@/design-system/components/ErrorState";
import { ErrorShopUnavailableIllustration } from "@/design-system/illustrations/ErrorShopUnavailableIllustration";

/**
 * Boutique introuvable ou non visible (03 §2.3) : l'API renvoie `404`. Page « Cette boutique n'est
 * pas disponible » avec un retour à l'accueil, dans la coquille du site public.
 */
export function ShopNotFound() {
  const { t } = useTranslation("public-shop");
  const { t: tCommon } = useTranslation();
  return (
    <ErrorState
      headingLevel={1}
      illustration={<ErrorShopUnavailableIllustration />}
      title={t("shop.unavailableTitle")}
      description={t("shop.unavailableText")}
      action={
        <Link to="/" className={buttonVariants({ variant: "outline" })}>
          {tCommon("states.home")}
        </Link>
      }
    />
  );
}
