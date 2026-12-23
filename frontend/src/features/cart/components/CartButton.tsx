import { ShoppingCart } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { cn } from "@/shared/lib/cn";

import { useCartCount } from "../store";
import { CartDrawer } from "./CartDrawer";

/**
 * Bouton panier d'une boutique (03 §2.5) : icône avec une pastille du nombre d'articles, qui ouvre
 * le tiroir du panier. Le compteur vient du magasin local (aucun appel réseau tant que le tiroir
 * reste fermé).
 */
export function CartButton({ slug, className }: { slug: string; className?: string }) {
  const { t } = useTranslation("cart");
  const [open, setOpen] = useState(false);
  const count = useCartCount(slug);
  const label = count > 0 ? t("button.openCount", { count }) : t("button.open");

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        aria-label={label}
        className={cn("relative", className)}
        onClick={() => setOpen(true)}
      >
        <ShoppingCart aria-hidden="true" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -end-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-fg tabular-nums"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Button>
      <CartDrawer slug={slug} open={open} onOpenChange={setOpen} />
    </>
  );
}
