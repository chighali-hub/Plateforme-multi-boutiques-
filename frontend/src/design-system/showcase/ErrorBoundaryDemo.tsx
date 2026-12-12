import { Bomb } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Button } from "@/design-system/components/Button";
import { buttonVariants } from "@/design-system/components/buttonVariants";

import { ShowcaseGroup } from "./ShowcaseGroup";

/** Composant qui échoue à l'affichage, pour montrer l'ErrorBoundary de la route. */
function Crash(): never {
  throw new Error("Erreur de démonstration (/_design)");
}

/** Bouton qui provoque une erreur, liens vers les pages globales réelles. */
export function ErrorBoundaryDemo() {
  const { t } = useTranslation("design");
  const [crashed, setCrashed] = useState(false);
  const link = buttonVariants({ variant: "outline", size: "sm" });
  return (
    <div className="flex flex-col gap-4">
      <ShowcaseGroup title={t("phase4.pages.throw")}>
        <Button variant="danger" onClick={() => setCrashed(true)}>
          <Bomb aria-hidden="true" />
          {t("phase4.pages.throw")}
        </Button>
        {crashed ? <Crash /> : null}
      </ShowcaseGroup>
      <ShowcaseGroup title={t("phase4.pages.links")}>
        <Link to="/page-qui-n-existe-pas" className={link}>
          {t("phase4.pages.notFoundLink")}
        </Link>
        <Link to="/compte-expire" className={link}>
          {t("phase4.pages.expiredLink")}
        </Link>
        <Link to="/compte-bloque" className={link}>
          {t("phase4.pages.blockedLink")}
        </Link>
      </ShowcaseGroup>
    </div>
  );
}
