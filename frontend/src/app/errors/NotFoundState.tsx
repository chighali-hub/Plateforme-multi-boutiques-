import { House } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";

import { buttonVariants } from "@/design-system/components/buttonVariants";
import { ErrorState } from "@/design-system/components/ErrorState";
import { notFoundIllustration } from "./lazyIllustrations";
import { ADMIN_BASE_PATH, adminPath, isWithin, SHOP_BASE_PATH, shopPath } from "@/shared/lib/paths";

const NotFoundIllustration = notFoundIllustration.Illustration;

/** Accueil de l'espace où l'on se trouve : tableau de bord admin ou boutique, sinon le site. */
function spaceHome(pathname: string): string {
  if (isWithin(pathname, ADMIN_BASE_PATH)) return adminPath();
  if (isWithin(pathname, SHOP_BASE_PATH)) return shopPath();
  return "/";
}

/** Page introuvable (10 §3.2, `error-404`), avec retour à l'accueil de l'espace. */
export function NotFoundState() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <ErrorState
      headingLevel={1}
      illustration={<NotFoundIllustration />}
      title={t("states.notFound.title")}
      description={t("states.notFound.text")}
      action={
        <Link to={spaceHome(pathname)} className={buttonVariants({ variant: "primary" })}>
          <House aria-hidden="true" />
          {t("states.home")}
        </Link>
      }
    />
  );
}
