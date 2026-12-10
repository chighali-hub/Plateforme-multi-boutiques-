import { Navigate, Outlet, useLocation } from "react-router";

import { useSession } from "@/shared/auth";
import { ADMIN_BASE_PATH, SHOP_LOGIN_PATH } from "@/shared/lib/paths";

import { loginRedirect } from "./loginRedirect";
import { SessionLoading } from "./SessionLoading";

/** Espace boutique : réservé à un utilisateur `SHOP` connecté. */
export function RequireShop() {
  const { status, user, ended } = useSession();
  const location = useLocation();
  if (status === "loading") return <SessionLoading />;
  if (status === "anonymous" || !user) {
    const { to, state } = loginRedirect(
      ended,
      SHOP_LOGIN_PATH,
      `${location.pathname}${location.search}`,
    );
    return <Navigate to={to} state={state} replace />;
  }
  if (user.role === "ADMIN") return <Navigate to={ADMIN_BASE_PATH} replace />;
  return <Outlet />;
}
