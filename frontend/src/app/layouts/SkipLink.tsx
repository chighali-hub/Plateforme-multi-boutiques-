import { useTranslation } from "react-i18next";

export const MAIN_CONTENT_ID = "contenu";

/** Lien « Aller au contenu », visible au focus clavier. */
export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-text focus:shadow-md"
    >
      {t("app.skipToContent")}
    </a>
  );
}
