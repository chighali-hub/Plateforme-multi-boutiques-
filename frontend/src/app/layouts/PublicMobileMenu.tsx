import { Menu } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Button } from "@/design-system/components/Button";
import { buttonVariants } from "@/design-system/components/buttonVariants";
import { Drawer } from "@/design-system/components/Drawer";
import { LanguageSwitch } from "@/design-system/components/LanguageSwitch";
import { ThemeToggle } from "@/design-system/components/ThemeToggle";

/**
 * Menu du site public sur téléphone : l'en-tête fixe reste sur une seule ligne, les liens
 * (« Créer votre boutique », « Se connecter »), la langue et le thème passent dans ce tiroir.
 * Suivre un lien ferme le tiroir. Masqué à partir de la largeur tablette.
 */
export default function PublicMobileMenu() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="sm:hidden">
      <Drawer
        title={t("nav.main")}
        size="full"
        closeLabel={t("nav.closeMenu")}
        open={open}
        onOpenChange={setOpen}
        trigger={
          <Button variant="ghost" size="icon" aria-label={t("nav.openMenu")}>
            <Menu aria-hidden="true" />
          </Button>
        }
      >
        <div className="flex flex-col gap-6">
          <nav aria-label={t("nav.main")} className="flex flex-col gap-3">
            <Link
              to="/creer-ma-boutique"
              onClick={close}
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              {t("nav.createShop")}
            </Link>
            <Link
              to="/connexion"
              onClick={close}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              {t("nav.login")}
            </Link>
          </nav>
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <LanguageSwitch />
            <ThemeToggle />
          </div>
        </div>
      </Drawer>
    </div>
  );
}
