import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";

import { onboardingStepOf, reloadUser, shopStateOf, useSession } from "@/shared/auth";

import { resolveShopRedirect } from "./shopStateRedirect";

/**
 * Pages de l'espace boutique accessibles selon l'état de la boutique (03 §4.1). Ce n'est qu'un
 * confort : l'API refuse de toute façon les accès interdits (04 §4).
 */
export function RequireShopState() {
  const { user } = useSession();
  const { pathname } = useLocation();
  const state = shopStateOf(user);
  const locked = state === "EXPIRED" || state === "BLOCKED";

  useEffect(() => {
    // Boutique expirée ou bloquée : la requête suivante reçoit 403 SHOP_EXPIRED / SHOP_BLOCKED,
    // traité globalement (session vidée, page dédiée).
    if (locked) void reloadUser().catch(() => undefined);
  }, [locked]);

  const target = resolveShopRedirect(state, onboardingStepOf(user), pathname);
  if (target && target !== pathname) return <Navigate to={target} replace />;
  return <Outlet />;
}
