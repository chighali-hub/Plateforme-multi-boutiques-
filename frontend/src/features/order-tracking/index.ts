/**
 * Interface publique de la fonctionnalité « order-tracking » (04-architecture.md §3) : la coquille
 * publique y prend la cloche, la confirmation de commande y mémorise une commande à suivre.
 */
export { OrderBell } from "./components/OrderBell";
export { tracking, type TrackedRef, useTrackedCount, useTrackedRefs } from "./store";
