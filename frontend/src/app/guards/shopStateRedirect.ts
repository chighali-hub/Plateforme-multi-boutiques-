/**
 * Redirections selon l'état de la boutique (03-pages-et-parcours.md §4.1), en fonction pure
 * pour être testée ligne par ligne.
 *
 * Renvoie le chemin vers lequel rediriger, ou `null` si la page est accessible.
 */
import type { OnboardingStep, ShopState } from "@/shared/auth";
import { SHOP_BASE_PATH, shopPath } from "@/shared/lib/paths";

/** Première partie du chemin dans l'espace boutique : `""` (tableau de bord), `commandes`… */
export function shopSection(pathname: string): string | null {
  if (pathname !== SHOP_BASE_PATH && !pathname.startsWith(`${SHOP_BASE_PATH}/`)) return null;
  return pathname.slice(SHOP_BASE_PATH.length).split("/").find(Boolean) ?? "";
}

interface Rule {
  allowed: readonly string[];
  fallback: string;
}

const RULES = {
  CHOOSE_DESIGN: { allowed: ["bienvenue", "design"], fallback: "bienvenue" },
  ACCEPT_TERMS: { allowed: ["design", "conditions"], fallback: "conditions" },
  PENDING: { allowed: ["", "notifications", "parametres"], fallback: "" },
  REJECTED: { allowed: ["", "profil", "parametres", "notifications"], fallback: "" },
} satisfies Record<string, Rule>;

function ruleFor(state: ShopState, step: OnboardingStep | null): Rule | null {
  switch (state) {
    case "ONBOARDING":
      // VERIFY_EMAIL n'a pas de jetons (connexion refusée tant que l'e-mail n'est pas vérifié) ;
      // COMPLETED fait passer la boutique en PENDING. Par prudence : première étape possible.
      return step === "ACCEPT_TERMS" || step === "COMPLETED"
        ? RULES.ACCEPT_TERMS
        : RULES.CHOOSE_DESIGN;
    case "PENDING":
      return RULES.PENDING;
    case "REJECTED":
      return RULES.REJECTED;
    // ACTIVE : tout est accessible. EXPIRED / BLOCKED : l'API répond 403 à la requête suivante
    // (RequireShopState la déclenche), ce qui mène à /compte-expire ou /compte-bloque.
    case "ACTIVE":
    case "EXPIRED":
    case "BLOCKED":
      return null;
  }
}

export function resolveShopRedirect(
  state: ShopState | null,
  step: OnboardingStep | null,
  pathname: string,
): string | null {
  const section = shopSection(pathname);
  if (section === null || state === null) return null;
  const rule = ruleFor(state, step);
  if (!rule || rule.allowed.includes(section)) return null;
  return shopPath(rule.fallback);
}
