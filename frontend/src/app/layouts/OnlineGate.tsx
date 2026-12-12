import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ErrorState } from "@/design-system/components/ErrorState";
import { useOnlineStatus } from "@/shared/hooks/useOnlineStatus";

/**
 * État « hors connexion » (10 §3.2, `error-offline`) à la place du contenu de la page tant que
 * le navigateur est déconnecté. La page reste montée, seulement masquée : un formulaire en cours
 * garde sa saisie. Au retour du réseau, TanStack Query relance seul les requêtes en attente
 * (« nous réessaierons automatiquement ») ; « Réessayer » les relance tout de suite.
 */
export function OnlineGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const online = useOnlineStatus();
  const queryClient = useQueryClient();
  return (
    <>
      {online ? null : (
        <ErrorState
          announce
          headingLevel={1}
          title={t("states.offline.title")}
          description={t("states.offline.text")}
          onRetry={() => void queryClient.refetchQueries({ type: "active" })}
        />
      )}
      <div hidden={!online} className={online ? "contents" : undefined}>
        {children}
      </div>
    </>
  );
}
