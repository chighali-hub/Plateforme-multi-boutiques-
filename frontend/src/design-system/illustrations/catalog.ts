/**
 * Catalogue des 31 illustrations de 10 §3, dans l'ordre du document : identifiant, composant,
 * famille et chargement à la demande. Pour les autres développeurs : chaque page importe
 * directement le composant dont elle a besoin (`<EmptyCartIllustration />`) ; le catalogue sert
 * à la galerie de /_design et aux tests. Chaque illustration est un module séparé : aucune
 * n'entre dans le paquet initial.
 */
import type { ComponentType } from "react";

import type { IllustrationProps } from "./IllustrationSvg";

export type IllustrationFamily = "empty" | "error" | "success" | "waiting";

export interface IllustrationEntry {
  /** Identifiant de 10 §3 (`empty-cart`, `error-404`…). */
  id: string;
  /** Nom du composant et du fichier. */
  name: string;
  family: IllustrationFamily;
  /** Montre une direction : retournée en arabe (10 §1). */
  directional?: boolean;
  load: () => Promise<ComponentType<IllustrationProps>>;
}

export const ILLUSTRATIONS: readonly IllustrationEntry[] = [
  {
    id: "empty-shops",
    name: "EmptyShopsIllustration",
    family: "empty",
    load: () => import("./EmptyShopsIllustration").then((module) => module.EmptyShopsIllustration),
  },
  {
    id: "empty-search",
    name: "EmptySearchIllustration",
    family: "empty",
    load: () =>
      import("./EmptySearchIllustration").then((module) => module.EmptySearchIllustration),
  },
  {
    id: "empty-filters",
    name: "EmptyFiltersIllustration",
    family: "empty",
    load: () =>
      import("./EmptyFiltersIllustration").then((module) => module.EmptyFiltersIllustration),
  },
  {
    id: "empty-cart",
    name: "EmptyCartIllustration",
    family: "empty",
    load: () => import("./EmptyCartIllustration").then((module) => module.EmptyCartIllustration),
  },
  {
    id: "empty-tracked-orders",
    name: "EmptyTrackedOrdersIllustration",
    family: "empty",
    load: () =>
      import("./EmptyTrackedOrdersIllustration").then(
        (module) => module.EmptyTrackedOrdersIllustration,
      ),
  },
  {
    id: "empty-products",
    name: "EmptyProductsIllustration",
    family: "empty",
    load: () =>
      import("./EmptyProductsIllustration").then((module) => module.EmptyProductsIllustration),
  },
  {
    id: "empty-categories",
    name: "EmptyCategoriesIllustration",
    family: "empty",
    load: () =>
      import("./EmptyCategoriesIllustration").then((module) => module.EmptyCategoriesIllustration),
  },
  {
    id: "empty-orders",
    name: "EmptyOrdersIllustration",
    family: "empty",
    load: () =>
      import("./EmptyOrdersIllustration").then((module) => module.EmptyOrdersIllustration),
  },
  {
    id: "empty-import-errors",
    name: "EmptyImportErrorsIllustration",
    family: "empty",
    load: () =>
      import("./EmptyImportErrorsIllustration").then(
        (module) => module.EmptyImportErrorsIllustration,
      ),
  },
  {
    id: "empty-notifications",
    name: "EmptyNotificationsIllustration",
    family: "empty",
    load: () =>
      import("./EmptyNotificationsIllustration").then(
        (module) => module.EmptyNotificationsIllustration,
      ),
  },
  {
    id: "empty-banks",
    name: "EmptyBanksIllustration",
    family: "empty",
    load: () => import("./EmptyBanksIllustration").then((module) => module.EmptyBanksIllustration),
  },
  {
    id: "empty-admin-pending",
    name: "EmptyAdminPendingIllustration",
    family: "empty",
    load: () =>
      import("./EmptyAdminPendingIllustration").then(
        (module) => module.EmptyAdminPendingIllustration,
      ),
  },
  {
    id: "error-404",
    name: "Error404Illustration",
    family: "error",
    directional: true,
    load: () => import("./Error404Illustration").then((module) => module.Error404Illustration),
  },
  {
    id: "error-shop-unavailable",
    name: "ErrorShopUnavailableIllustration",
    family: "error",
    load: () =>
      import("./ErrorShopUnavailableIllustration").then(
        (module) => module.ErrorShopUnavailableIllustration,
      ),
  },
  {
    id: "error-product-unavailable",
    name: "ErrorProductUnavailableIllustration",
    family: "error",
    load: () =>
      import("./ErrorProductUnavailableIllustration").then(
        (module) => module.ErrorProductUnavailableIllustration,
      ),
  },
  {
    id: "error-generic",
    name: "ErrorGenericIllustration",
    family: "error",
    load: () =>
      import("./ErrorGenericIllustration").then((module) => module.ErrorGenericIllustration),
  },
  {
    id: "error-offline",
    name: "ErrorOfflineIllustration",
    family: "error",
    load: () =>
      import("./ErrorOfflineIllustration").then((module) => module.ErrorOfflineIllustration),
  },
  {
    id: "error-forbidden",
    name: "ErrorForbiddenIllustration",
    family: "error",
    load: () =>
      import("./ErrorForbiddenIllustration").then((module) => module.ErrorForbiddenIllustration),
  },
  {
    id: "account-expired",
    name: "AccountExpiredIllustration",
    family: "error",
    load: () =>
      import("./AccountExpiredIllustration").then((module) => module.AccountExpiredIllustration),
  },
  {
    id: "account-blocked",
    name: "AccountBlockedIllustration",
    family: "error",
    load: () =>
      import("./AccountBlockedIllustration").then((module) => module.AccountBlockedIllustration),
  },
  {
    id: "upload-failed",
    name: "UploadFailedIllustration",
    family: "error",
    load: () =>
      import("./UploadFailedIllustration").then((module) => module.UploadFailedIllustration),
  },
  {
    id: "import-failed",
    name: "ImportFailedIllustration",
    family: "error",
    load: () =>
      import("./ImportFailedIllustration").then((module) => module.ImportFailedIllustration),
  },
  {
    id: "success-order",
    name: "SuccessOrderIllustration",
    family: "success",
    load: () =>
      import("./SuccessOrderIllustration").then((module) => module.SuccessOrderIllustration),
  },
  {
    id: "success-submitted",
    name: "SuccessSubmittedIllustration",
    family: "success",
    directional: true,
    load: () =>
      import("./SuccessSubmittedIllustration").then(
        (module) => module.SuccessSubmittedIllustration,
      ),
  },
  {
    id: "success-import",
    name: "SuccessImportIllustration",
    family: "success",
    load: () =>
      import("./SuccessImportIllustration").then((module) => module.SuccessImportIllustration),
  },
  {
    id: "success-recharged",
    name: "SuccessRechargedIllustration",
    family: "success",
    load: () =>
      import("./SuccessRechargedIllustration").then(
        (module) => module.SuccessRechargedIllustration,
      ),
  },
  {
    id: "success-password",
    name: "SuccessPasswordIllustration",
    family: "success",
    load: () =>
      import("./SuccessPasswordIllustration").then((module) => module.SuccessPasswordIllustration),
  },
  {
    id: "welcome",
    name: "WelcomeIllustration",
    family: "waiting",
    load: () => import("./WelcomeIllustration").then((module) => module.WelcomeIllustration),
  },
  {
    id: "pending-validation",
    name: "PendingValidationIllustration",
    family: "waiting",
    load: () =>
      import("./PendingValidationIllustration").then(
        (module) => module.PendingValidationIllustration,
      ),
  },
  {
    id: "rejected",
    name: "RejectedIllustration",
    family: "waiting",
    load: () => import("./RejectedIllustration").then((module) => module.RejectedIllustration),
  },
  {
    id: "import-processing",
    name: "ImportProcessingIllustration",
    family: "waiting",
    directional: true,
    load: () =>
      import("./ImportProcessingIllustration").then(
        (module) => module.ImportProcessingIllustration,
      ),
  },
];
