import { useTranslation } from "react-i18next";

/** Affiché pendant le démarrage de la session (rafraîchissement puis `/auth/me/`). */
export function SessionLoading() {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex min-h-dvh items-center justify-center p-6 text-muted">
      {t("session.loading")}
    </div>
  );
}
