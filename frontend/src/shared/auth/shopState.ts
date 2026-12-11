/**
 * État de la boutique de l'utilisateur connecté.
 *
 * Le schéma OpenAPI type `UserShop.state` en simple `string` (écart du backend) : il est
 * ramené ici aux valeurs de `StateEnum`, une valeur inconnue donnant `null`.
 */
import type { components } from "@/shared/api/schema";

export type User = components["schemas"]["User"];
export type ShopState = components["schemas"]["StateEnum"];
export type OnboardingStep = components["schemas"]["OnboardingStepEnum"];

const SHOP_STATES: readonly ShopState[] = [
  "ONBOARDING",
  "PENDING",
  "REJECTED",
  "ACTIVE",
  "EXPIRED",
  "BLOCKED",
];

export function isShopState(value: unknown): value is ShopState {
  return (SHOP_STATES as readonly unknown[]).includes(value);
}

export function shopStateOf(user: User | null): ShopState | null {
  const state = user?.shop?.state;
  return isShopState(state) ? state : null;
}

export function onboardingStepOf(user: User | null): OnboardingStep | null {
  return user?.shop?.onboarding_step ?? null;
}
