/**
 * Serveur MSW des tests Vitest : simule l'API au niveau réseau
 * (docs/Documentation-frontend/06-strategie-de-tests.md §2-3).
 *
 * Chaque fonctionnalité déclare ses réponses dans son propre fichier
 * `src/features/<f>/handlers.ts` et les ajoute ici, une ligne par fonctionnalité
 * (05-regles-de-travail.md §5) :
 *
 *   import { catalogHandlers } from "@/features/shop-catalog/handlers";
 *   export const handlers = [...catalogHandlers];
 *
 * Un test peut remplacer une réponse pour son seul cas avec `server.use(...)` :
 * les remplacements sont annulés après chaque test (src/test/setup.ts).
 */
import type { RequestHandler } from "msw";
import { setupServer } from "msw/node";

import { cartHandlers } from "@/features/cart/handlers";
import { checkoutHandlers } from "@/features/checkout/handlers";
import { orderTrackingHandlers } from "@/features/order-tracking/handlers";
import { publicShopHandlers } from "@/features/public-shop/handlers";
import { publicShopsHandlers } from "@/features/public-shops/handlers";
import { shopAuthHandlers } from "@/features/shop-auth/handlers";
import { apiHandlers } from "@/shared/api/handlers";
import { authHandlers } from "@/shared/auth/handlers";

export const handlers: RequestHandler[] = [
  ...apiHandlers,
  ...authHandlers,
  ...shopAuthHandlers,
  // « public-shop » avant « public-shops » : la page boutique reçoit une vraie boutique,
  // le préchargement de l'accueil garde la sienne (gestionnaires plus spécifiques d'abord).
  ...publicShopHandlers,
  ...publicShopsHandlers,
  ...cartHandlers,
  ...checkoutHandlers,
  ...orderTrackingHandlers,
];

export const server = setupServer(...handlers);
