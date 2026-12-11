import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { Card } from "@/design-system/components/Card";
import { ProductCard } from "@/design-system/components/ProductCard";
import { ShopCard } from "@/design-system/components/ShopCard";

/** Couleurs d'essai : prune, très claire, très foncée, couleur moyenne (dégradé assombri). */
const SHOP_COLORS = [
  { primary: "#7C2D5B", accent: "#D4A52A", products: 280 },
  { primary: "#FFFDF5", accent: "#047857", products: 1 },
  { primary: "#0B1320", accent: "#FACC15", products: 1250 },
  { primary: "#808080", accent: "#808080", products: 0 },
];
const SHOP_NAMES = ["Aïcha Mode", "TechShop", "Épices du Sahel", "Kiffa Couture"];

/** `Card`, `ShopCard`, `ProductCard`. */
export function CardsGallery() {
  const { t } = useTranslation("design");
  const [cart, setCart] = useState<Record<number, number>>({ 2: 2 });
  const setQuantity = (id: number, quantity: number) => setCart({ ...cart, [id]: quantity });
  const products = [
    { id: 1, name: t("partD.cards.product1"), price: 2500, thumbnail_url: "/favicon.svg" },
    { id: 2, name: t("partD.cards.product2"), price: 12000, thumbnail_url: null },
    { id: 3, name: t("partD.cards.product3"), price: "450.00", thumbnail_url: null },
  ];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted">{t("partD.cards.card")}</h4>
        <Card
          title={t("partD.cards.cardTitle")}
          description={t("partD.cards.cardText")}
          actions={
            <Button size="sm" variant="outline">
              {t("partD.cards.cardAction")}
            </Button>
          }
          footer={<span className="text-xs text-muted">{t("partD.cards.cardFooter")}</span>}
          className="max-w-md"
        >
          <p className="text-sm">{t("partD.cards.cardBody")}</p>
        </Card>
      </div>
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted">{t("partD.cards.shops")}</h4>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {SHOP_COLORS.map((colors, index) => (
            <li key={colors.primary}>
              <ShopCard
                headingLevel={5}
                to="/_design"
                shop={{
                  id: index + 1,
                  name: SHOP_NAMES[index] ?? "",
                  slug: `boutique-${index + 1}`,
                  description: t(
                    `partD.cards.shopDescription${(index + 1) as 1 | 2 | 3 | 4}` as const,
                  ),
                  logo_url: index === 0 ? "/favicon.svg" : null,
                  primary_color: colors.primary,
                  accent_color: colors.accent,
                  products_count: colors.products,
                }}
              />
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted">{t("partD.cards.products")}</h4>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard
                headingLevel={5}
                product={product}
                to="/_design"
                quantity={cart[product.id] ?? 0}
                maxQuantity={5}
                onAdd={() => setQuantity(product.id, 1)}
                onQuantityChange={(quantity) => setQuantity(product.id, quantity)}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
