import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { toast } from "@/design-system/components/toast";

import { cart, CART_MAX_QUANTITY } from "../store";

/**
 * Ajout au panier depuis la fiche produit (03 §2.4) : sélecteur de quantité (1 à 99) puis bouton
 * « Ajouter au panier ». L'ajout confirme par une notification ; la quantité repart à 1.
 */
export function AddToCart({
  slug,
  productId,
  productName,
}: {
  slug: string;
  productId: number;
  productName: string;
}) {
  const { t } = useTranslation("cart");
  const [quantity, setQuantity] = useState(1);
  const clamp = (value: number) => Math.max(1, Math.min(CART_MAX_QUANTITY, value));

  const add = () => {
    cart.add(slug, productId, quantity);
    toast.success(t("add.added", { name: productName }));
    setQuantity(1);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div
        role="group"
        aria-label={t("add.quantity")}
        className="flex items-center gap-1 self-start rounded-md border border-border-input p-1"
      >
        <Button
          variant="ghost"
          size="icon"
          className="size-10"
          aria-label={t("add.decrease")}
          disabled={quantity <= 1}
          onClick={() => setQuantity((value) => clamp(value - 1))}
        >
          <Minus aria-hidden="true" />
        </Button>
        <output
          aria-live="polite"
          className="min-w-10 text-center text-base font-semibold tabular-nums"
        >
          {quantity}
        </output>
        <Button
          variant="ghost"
          size="icon"
          className="size-10"
          aria-label={t("add.increase")}
          disabled={quantity >= CART_MAX_QUANTITY}
          onClick={() => setQuantity((value) => clamp(value + 1))}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
      <Button onClick={add} className="sm:flex-1">
        <ShoppingBag aria-hidden="true" />
        {t("add.label")}
      </Button>
    </div>
  );
}
