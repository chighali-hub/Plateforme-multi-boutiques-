import type { ReactNode } from "react";
import { Outlet } from "react-router";

import { LanguageSwitch } from "@/design-system/components/LanguageSwitch";
import { SpaceRoot } from "@/design-system/components/SpaceRoot";
import { ThemeToggle } from "@/design-system/components/ThemeToggle";
import { Toasts } from "@/design-system/components/Toasts";

import { LogoutButton } from "./controls/LogoutButton";
import { NavDrawer } from "./controls/NavDrawer";
import { type NavItem, SpaceNav } from "./controls/SpaceNav";
import { OnlineGate } from "./OnlineGate";
import { MAIN_CONTENT_ID, SkipLink } from "./SkipLink";

/**
 * Structure commune aux espaces boutique et administrateur : barre du haut, menu latéral sur
 * ordinateur, tiroir sur téléphone (03 §4.3).
 */
export function DashboardShell({
  space,
  title,
  navLabel,
  items,
  actions,
}: {
  space: "shop" | "admin";
  title: string;
  navLabel: string;
  items: readonly NavItem[];
  /** Éléments propres à l'espace dans la barre du haut (« Voir ma boutique »…). */
  actions?: ReactNode;
}) {
  return (
    <SpaceRoot space={space} className="flex min-h-dvh flex-col bg-bg text-text">
      <SkipLink />
      <header className="border-b border-border bg-surface">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <NavDrawer label={navLabel} items={items} />
          <p className="me-auto text-lg font-bold text-primary">{title}</p>
          {actions}
          <LanguageSwitch />
          <ThemeToggle />
          <LogoutButton />
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="hidden w-60 shrink-0 border-e border-border bg-surface p-3 md:block">
          <SpaceNav label={navLabel} items={items} />
        </aside>
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className="min-w-0 flex-1 p-4 md:p-6">
          <OnlineGate>
            <Outlet />
          </OnlineGate>
        </main>
      </div>
      <Toasts />
    </SpaceRoot>
  );
}
