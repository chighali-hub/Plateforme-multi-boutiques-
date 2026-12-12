/**
 * Apparence commune des fenêtres, tiroirs, menus et panneaux (09 §2.2 `surface-raised`, §7.3).
 * Animations CSS branchées sur les jetons : Radix attend leur fin avant de retirer l'élément.
 * « Réduire les animations » les ramène à 1 ms (règle globale de tokens.css).
 */

/** Voile derrière une fenêtre ou un tiroir : fondu en 150 ms. */
export const OVERLAY =
  "fixed inset-0 z-40 bg-text/40 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out dark:bg-bg/70";

/** Surface surélevée (menus, fenêtres, tiroirs). */
export const RAISED_SURFACE = "border border-border bg-surface-raised text-text shadow-lg";

/** Panneau flottant (menu, panneau, infobulle) : apparition depuis son bouton. */
export const FLOATING =
  "z-50 origin-(--radix-popper-transform-origin) data-[state=open]:animate-pop-in data-[state=closed]:animate-fade-out data-[state=delayed-open]:animate-pop-in";
