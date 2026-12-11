import { Menu } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { Drawer } from "@/design-system/components/Drawer";

import { type NavItem, SpaceNav } from "./SpaceNav";

/**
 * Menu des espaces sur téléphone (03 §4.3, 09 §3.3) : `Drawer` du design system ouvert depuis le
 * côté « fin », pleine largeur sur téléphone. Fermé par Échap, par le bouton « Fermer le menu »
 * ou en suivant un lien ; le focus revient au bouton « Ouvrir le menu ».
 */
export function NavDrawer({ label, items }: { label: string; items: readonly NavItem[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <Drawer
        title={label}
        hideTitle
        size="full"
        closeLabel={t("nav.closeMenu")}
        open={open}
        onOpenChange={setOpen}
        trigger={
          <Button variant="outline" size="sm">
            <Menu aria-hidden="true" />
            {open ? t("nav.closeMenu") : t("nav.openMenu")}
          </Button>
        }
      >
        <SpaceNav label={label} items={items} onNavigate={() => setOpen(false)} />
      </Drawer>
    </div>
  );
}
