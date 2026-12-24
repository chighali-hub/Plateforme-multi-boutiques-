import { FEATURE_NAMESPACES } from "@/app/i18n";
import { i18n } from "@/shared/i18n";

/**
 * Préchargement des modules que le routeur charge à la demande (coquilles, page provisoire, pages d'erreur et de compte,
 * fenêtre des notifications éphémères) et des textes des fonctionnalités, en français et en
 * arabe (chaque page attend les siens avant de s'afficher).
 *
 * Sans lui, le premier test d'un fichier qui ouvre une coquille paie la transformation à froid
 * du module et de ses dépendances (primitives Radix, icônes) pendant son attente de la page :
 * sous la charge de la suite complète avec couverture, cette attente dépasse la seconde par
 * défaut de `findBy*`. Le préchargement déplace ce coût dans `beforeAll`, hors des attentes.
 */
export async function preloadLazyModules(): Promise<void> {
  await Promise.all([
    import("@/app/layouts/ShopLayout"),
    import("@/app/layouts/AdminLayout"),
    import("@/shared/routing/PlaceholderPage"),
    import("@/app/errors/NotFoundPage"),
    import("@/features/public-shops/pages/HomePage"),
    import("@/features/public-shops/pages/SearchResultsPage"),
    import("@/features/public-shop/pages/ShopPage"),
    import("@/features/public-shop/pages/ProductPage"),
    import("@/features/checkout/pages/CheckoutPage"),
    import("@/features/checkout/pages/OrderConfirmationPage"),
    import("@/features/order-tracking/pages/MyOrdersPage"),
    import("@/features/shop-auth/pages/LoginPage"),
    import("@/features/shop-auth/pages/RegisterPage"),
    import("@/features/shop-auth/pages/VerifyEmailPage"),
    import("@/features/shop-auth/pages/ForgotPasswordPage"),
    import("@/features/shop-auth/pages/AccountExpiredPage"),
    import("@/features/shop-auth/pages/AccountBlockedPage"),
    import("@/design-system/components/ToastViewport"),
    i18n.reloadResources(["fr", "ar"], FEATURE_NAMESPACES),
  ]);
}

/** Délai du `beforeAll` de préchargement : transformation à froid sous couverture. */
export const PRELOAD_TIMEOUT = 30_000;
