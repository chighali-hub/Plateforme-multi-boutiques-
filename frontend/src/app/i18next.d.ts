/**
 * Types des clés de traduction : `t("nav.home")` est vérifié à la compilation.
 * Les textes français font référence ; `npm run i18n:check` garantit que l'arabe a les mêmes clés.
 * Chaque fonctionnalité ajoute ici son espace de noms (une ligne par fonctionnalité).
 */
import "i18next";

import type frDesign from "@/design-system/showcase/locales/fr.json";
import type frCart from "@/features/cart/locales/fr.json";
import type frCheckout from "@/features/checkout/locales/fr.json";
import type frOrderTracking from "@/features/order-tracking/locales/fr.json";
import type frPublicShop from "@/features/public-shop/locales/fr.json";
import type frPublicShops from "@/features/public-shops/locales/fr.json";
import type frShopAuth from "@/features/shop-auth/locales/fr.json";
import type frCommon from "@/shared/i18n/fr/common.json";
import type frErrors from "@/shared/i18n/fr/errors.json";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: {
      common: typeof frCommon;
      errors: typeof frErrors;
      "shop-auth": typeof frShopAuth;
      "public-shop": typeof frPublicShop;
      "public-shops": typeof frPublicShops;
      cart: typeof frCart;
      checkout: typeof frCheckout;
      "order-tracking": typeof frOrderTracking;
      // Page /_design, développement seulement (src/design-system/showcase).
      design: typeof frDesign;
    };
  }
}
