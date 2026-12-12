import { useTranslation } from "react-i18next";
import { Link, Outlet } from "react-router";

import { LanguageSwitch } from "@/design-system/components/LanguageSwitch";
import { SpaceRoot } from "@/design-system/components/SpaceRoot";
import { ThemeToggle } from "@/design-system/components/ThemeToggle";
import { Toasts } from "@/design-system/components/Toasts";

import { OnlineGate } from "./OnlineGate";
import { MAIN_CONTENT_ID, SkipLink } from "./SkipLink";

/**
 * Coquille des pages de connexion et d'inscription : en-tête réduit, contenu centré.
 * `space` donne l'apparence de l'espace concerné (`shop` : Oasis ; `admin` : Registre, 09 §2.4).
 */
export function AuthLayout({ space }: { space: "shop" | "admin" }) {
  const { t } = useTranslation();
  return (
    <SpaceRoot space={space} className="flex min-h-dvh flex-col bg-bg text-text">
      <SkipLink />
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          {space === "shop" ? (
            <Link to="/" className="me-auto text-lg font-bold text-primary">
              {t("app.name")}
            </Link>
          ) : (
            <p className="me-auto text-lg font-bold text-primary">{t("space.admin")}</p>
          )}
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </header>
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center p-4"
      >
        <OnlineGate>
          <Outlet />
        </OnlineGate>
      </main>
      <Toasts />
    </SpaceRoot>
  );
}
