/**
 * Fabriques de données de test, typées par le schéma OpenAPI : un changement de l'API
 * casse la compilation des tests au lieu de les rendre faussement verts.
 */
import type { components } from "@/shared/api/schema";

type Schemas = components["schemas"];

export type User = Schemas["User"];
export type UserShop = Schemas["UserShop"];
export type Tokens = Schemas["Tokens"];
export type TokenPair = Schemas["TokenPair"];
export type PlatformInfo = Schemas["PlatformInfo"];

let sequence = 0;
const nextId = () => {
  sequence += 1;
  return sequence;
};

export function makeUserShop(overrides: Partial<UserShop> = {}): UserShop {
  const id = nextId();
  return {
    id,
    name: `Boutique ${id}`,
    slug: `boutique-${id}`,
    logo_url: null,
    state: "ACTIVE",
    onboarding_step: "COMPLETED",
    expires_at: "2027-01-31T10:00:00+00:00",
    ...overrides,
  };
}

export function makeShopUser(
  shop: Partial<UserShop> = {},
  overrides: Partial<Omit<User, "shop">> = {},
): User {
  const id = nextId();
  return {
    id,
    email: `boutique${id}@example.com`,
    role: "SHOP",
    is_email_verified: true,
    shop: makeUserShop(shop),
    ...overrides,
  };
}

export function makeAdminUser(overrides: Partial<Omit<User, "shop">> = {}): User {
  return {
    id: nextId(),
    email: "admin@plateforme.mr",
    role: "ADMIN",
    is_email_verified: true,
    shop: null,
    ...overrides,
  };
}

export function makeTokenPair(overrides: Partial<TokenPair> = {}): TokenPair {
  const id = nextId();
  return { access: `access-${id}`, refresh: `refresh-${id}`, ...overrides };
}

export function makeTokens(
  user: User = makeShopUser(),
  overrides: Partial<TokenPair> = {},
): Tokens {
  return { ...makeTokenPair(overrides), user };
}

/** Contacts publics de l'administration (`GET /public/platform-info/`). */
export function makePlatformInfo(overrides: Partial<PlatformInfo> = {}): PlatformInfo {
  return {
    admin_whatsapp: "22334455",
    admin_whatsapp_url: "https://wa.me/22222334455",
    admin_contact_email: "contact@plateforme.mr",
    deposit_percent: 40,
    ...overrides,
  };
}

/** Corps d'erreur au format de l'API (03-reference-api.md §0.4). */
export function apiErrorBody(code: string, details: Record<string, unknown> = {}, message = code) {
  return { error: { code, message, details } };
}
