/**
 * Types des clés de traduction : `t("nav.home")` est vérifié à la compilation.
 * Les textes français font référence ; `npm run i18n:check` garantit que l'arabe a les mêmes clés.
 * Chaque fonctionnalité ajoute ici son espace de noms (une ligne par fonctionnalité).
 */
import "i18next";

import type frCommon from "@/shared/i18n/fr/common.json";
import type frErrors from "@/shared/i18n/fr/errors.json";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: {
      common: typeof frCommon;
      errors: typeof frErrors;
    };
  }
}
