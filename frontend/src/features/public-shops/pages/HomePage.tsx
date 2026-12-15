import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { buttonVariants } from "@/design-system/components/buttonVariants";

import { usePublicShops } from "../api";
import { SearchBox } from "../components/SearchBox";
import { ShopResults } from "../components/ShopResults";

/**
 * Accueil `/` (03 §2.1) : bandeau avec la grande barre de recherche, grille des boutiques
 * (aux couleurs de chacune) avec « Voir plus », et encart d'appel aux commerçants.
 */
export function HomePage() {
  const { t } = useTranslation("public-shops");
  const shops = usePublicShops();

  return (
    <div className="flex flex-col gap-12">
      <section
        aria-labelledby="accueil-titre"
        className="flex flex-col items-center gap-5 py-6 text-center"
      >
        <h1
          id="accueil-titre"
          className="text-3xl font-bold tracking-tight text-balance text-text sm:text-4xl"
        >
          {t("home.title")}
        </h1>
        <p className="max-w-2xl text-text-secondary">{t("home.subtitle")}</p>
        <SearchBox className="w-full max-w-2xl" />
      </section>

      <section aria-labelledby="boutiques-titre" className="flex flex-col gap-5">
        <h2 id="boutiques-titre" className="text-xl font-semibold text-text">
          {t("home.shopsHeading")}
        </h2>
        <ShopResults query={shops} variant="home" />
      </section>

      <section
        aria-labelledby="commercants-titre"
        className="flex flex-col items-center gap-3 rounded-2xl bg-primary-soft p-8 text-center"
      >
        <h2 id="commercants-titre" className="text-lg font-semibold text-text">
          {t("home.merchantTitle")}
        </h2>
        <p className="max-w-xl text-text-secondary">{t("home.merchantText")}</p>
        <Link to="/creer-ma-boutique" className={buttonVariants({ variant: "secondary" })}>
          {t("home.merchantCta")}
        </Link>
      </section>
    </div>
  );
}
