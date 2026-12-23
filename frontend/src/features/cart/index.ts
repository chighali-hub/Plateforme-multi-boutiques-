/**
 * Interface publique de la fonctionnalité « cart » (04-architecture.md §3) : les autres
 * fonctionnalités n'importent le panier que par ce fichier.
 */
export { AddToCart } from "./components/AddToCart";
export { CartButton } from "./components/CartButton";
export { CartDrawer } from "./components/CartDrawer";
export { useCartQuote } from "./api";
export {
  cart,
  CART_MAX_LINES,
  CART_MAX_QUANTITY,
  type CartLine,
  useCartCount,
  useCartLines,
  useCartQuantity,
} from "./store";
export type { CartBank, CartItemRequest, CartQuote, CartQuoteLine } from "./types";
