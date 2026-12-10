import { Navigate, Outlet, useLocation } from "react-router";

import { useSession } from "@/shared/auth";
import { ADMIN_LOGIN_PATH, SHOP_BASE_PATH } from "@/shared/lib/paths";

import { loginRedirect } from "./loginRedirect";
import { SessionLoading } from "./SessionLoading";

/** Espace administrateur : réservé à un utilisateur `ADMIN` connecté. */
export function RequireAdmin() {
  const { status, user, ended } = useSession();
  const location = useLocation();
  if (status === "loading") return <SessionLoading />;
  if (status === "anonymous" || !user) {
    const { to, state } = loginRedirect(
      ended,
      ADMIN_LOGIN_PATH,
      `${location.pathname}${location.search}`,
    );
    return <Navigate to={to} state={state} replace />;
  }
  if (user.role !== "ADMIN") return <Navigate to={SHOP_BASE_PATH} replace />;
  return <Outlet />;
}
