import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, Suspense, useEffect } from "react";
import { I18nextProvider } from "react-i18next";

import { queryClient as appQueryClient } from "@/shared/api/queryClient";
import { i18n } from "@/shared/i18n";

import "./i18n";

/**
 * Fournisseurs de l'application (04 §3) : cache des requêtes et traductions.
 * Le thème est appliqué par public/theme-init.js puis par le choix de l'utilisateur.
 */
export function Providers({
  children,
  queryClient = appQueryClient,
}: {
  children: ReactNode;
  queryClient?: typeof appQueryClient;
}) {
  useEffect(() => {
    // Les notifications sont rédigées par l'API dans la langue de la requête : un changement
    // de langue les recharge. Les contenus publics passent la langue dans leurs paramètres.
    const reload = () => void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    i18n.on("languageChanged", reload);
    return () => i18n.off("languageChanged", reload);
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <Suspense fallback={null}>{children}</Suspense>
      </I18nextProvider>
    </QueryClientProvider>
  );
}
