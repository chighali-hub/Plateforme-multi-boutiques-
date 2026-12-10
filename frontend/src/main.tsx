import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@/design-system/tokens.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";

import { Providers } from "@/app/providers";
import { createAppRouter } from "@/app/router";
import { bootstrapSession, installSession } from "@/shared/auth";

const container = document.getElementById("root");
if (!container) throw new Error("Élément #root introuvable dans index.html.");

// Session branchée sur le client HTTP et les autres onglets, puis rétablie depuis le
// `refresh` stocké (07 §4) ; les gardes attendent la fin de ce démarrage.
installSession();
void bootstrapSession();

const router = createAppRouter();

createRoot(container).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
