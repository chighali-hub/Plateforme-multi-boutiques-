import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { type NavItem, SpaceNav } from "./SpaceNav";

/**
 * Menu des espaces sur téléphone : bouton « Ouvrir le menu » et panneau de liens (motif
 * « disclosure », Échap pour fermer). Élément natif provisoire : la phase 2 fournit `Drawer`
 * du design system, qui remplacera ce composant sans toucher aux coquilles.
 */
export function NavDrawer({ label, items }: { label: string; items: readonly NavItem[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="rounded-md border border-border-input bg-surface px-3 py-1.5 text-sm font-medium text-text"
      >
        {open ? t("nav.closeMenu") : t("nav.openMenu")}
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full z-20 border-b border-border bg-surface p-4 shadow-md"
      >
        <SpaceNav label={label} items={items} onNavigate={() => setOpen(false)} />
      </div>
    </div>
  );
}
