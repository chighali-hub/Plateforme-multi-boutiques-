import { RotateCcw } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { ErrorState } from "@/design-system/components/ErrorState";
import { checkConnection } from "@/shared/api/connection";
import { useOnlineStatus } from "@/shared/hooks/useOnlineStatus";

import { offlineIllustration } from "../errors/lazyIllustrations";

const { Illustration: OfflineIllustration, preload: preloadOfflineIllustration } =
  offlineIllustration;

/** Intervalle entre deux vérifications automatiques tant que l'état est affiché. */
export const RECHECK_INTERVAL_MS = 10_000;

/**
 * État « hors connexion » (10 §3.2, `error-offline`) à la place du contenu de la page tant que
 * le navigateur est déconnecté **et** que l'API ne répond pas. La page reste montée, seulement
 * masquée : un formulaire en cours garde sa saisie. L'API est interrogée dès l'apparition de
 * l'état, puis toutes les 10 s (« nous réessaierons automatiquement ») et au clic sur
 * « Réessayer » : le site reste donc utilisable sur une machine sans Internet qui l'héberge.
 * L'illustration est téléchargée dès l'ouverture : une fois le réseau perdu, il serait trop tard.
 */
export function OnlineGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    void preloadOfflineIllustration();
  }, []);

  useEffect(() => {
    if (online) return;
    void checkConnection();
    const id = window.setInterval(() => void checkConnection(), RECHECK_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [online]);

  const retry = async () => {
    setChecking(true);
    await checkConnection();
    setChecking(false);
  };

  return (
    <>
      {online ? null : (
        <ErrorState
          announce
          illustration={<OfflineIllustration />}
          headingLevel={1}
          title={t("states.offline.title")}
          description={t("states.offline.text")}
          action={
            <Button
              loading={checking}
              icon={<RotateCcw aria-hidden="true" />}
              onClick={() => void retry()}
            >
              {t("states.retry")}
            </Button>
          }
        />
      )}
      <div hidden={!online} className={online ? "contents" : undefined}>
        {children}
      </div>
    </>
  );
}
