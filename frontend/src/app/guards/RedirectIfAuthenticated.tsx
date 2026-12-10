import { Navigate, Outlet, useSearchParams } from "react-router";

import { useSession } from "@/shared/auth";
import { ADMIN_BASE_PATH, SHOP_BASE_PATH } from "@/shared/lib/paths";
import { safeNextPath } from "@/shared/lib/safeRedirect";

import { SessionLoading } from "./SessionLoading";

/**
 * Pages de connexion et d'inscription : un utilisateur déjà connecté part vers `next`
 * (chemin interne seulement, 08 §5) ou vers l'accueil de son espace.
 */
export function RedirectIfAuthenticated() {
  const { status, user } = useSession();
  const [searchParams] = useSearchParams();
  if (status === "loading") return <SessionLoading />;
  if (status === "authenticated" && user) {
    const home = user.role === "ADMIN" ? ADMIN_BASE_PATH : SHOP_BASE_PATH;
    return <Navigate to={safeNextPath(searchParams.get("next"), home)} replace />;
  }
  return <Outlet />;
}
