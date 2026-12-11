import { useTranslation } from "react-i18next";

import { usePageTitle } from "./usePageTitle";

/** Page vide de la phase 3 : titre de la page et mention « disponible prochainement ». */
export function PlaceholderPage() {
  const { t } = useTranslation();
  const title = usePageTitle();
  return (
    <section aria-labelledby="titre-page" className="flex flex-col gap-3">
      <h1 id="titre-page" className="text-2xl font-bold tracking-tight text-text">
        {title}
      </h1>
      <p className="text-text-secondary">{t("placeholder.text")}</p>
    </section>
  );
}
