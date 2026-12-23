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
export type PublicShopCard = Schemas["PublicShopCard"];
export type PublicShopSuggestion = Schemas["PublicShopSuggestion"];
export type PaginatedPublicShopCardList = Schemas["PaginatedPublicShopCardList"];
export type PublicShopDetail = Schemas["PublicShopDetail"];
export type PublicCategory = Schemas["PublicCategory"];
export type PublicProduct = Schemas["PublicProduct"];
export type PublicProductDetail = Schemas["PublicProductDetail"];
export type PaginatedPublicProductList = Schemas["PaginatedPublicProductList"];
export type CartQuote = Schemas["CartQuote"];
export type CartQuoteLine = Schemas["CartQuoteLine"];
export type CartBank = Schemas["CartBank"];
export type OrderCreated = Schemas["OrderCreated"];
export type TrackResponse = Schemas["TrackResponse"];
export type TrackedOrder = Schemas["TrackedOrder"];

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

/** Carte d'une boutique sur la page d'accueil (`GET /public/shops/`). */
export function makePublicShopCard(overrides: Partial<PublicShopCard> = {}): PublicShopCard {
  const id = nextId();
  return {
    id,
    name: `Boutique ${id}`,
    slug: `boutique-${id}`,
    description: `Description de la boutique ${id}.`,
    logo_url: null,
    primary_color: "#7C2D5B",
    accent_color: "#D4A52A",
    products_count: 12,
    ...overrides,
  };
}

/** Suggestion d'autocomplétion (`GET /public/shops/suggest/`). */
export function makePublicShopSuggestion(
  overrides: Partial<PublicShopSuggestion> = {},
): PublicShopSuggestion {
  const id = nextId();
  return { name: `Boutique ${id}`, slug: `boutique-${id}`, logo_url: null, ...overrides };
}

/** Catégorie visible d'une boutique (`GET /public/shops/{slug}/`). */
export function makePublicCategory(overrides: Partial<PublicCategory> = {}): PublicCategory {
  const id = nextId();
  return { id, name: `Catégorie ${id}`, products_count: 8, ...overrides };
}

/** Page d'une boutique (`GET /public/shops/{slug}/`). */
export function makePublicShopDetail(overrides: Partial<PublicShopDetail> = {}): PublicShopDetail {
  const id = nextId();
  return {
    id,
    name: `Boutique ${id}`,
    slug: `boutique-${id}`,
    description: `Description de la boutique ${id}.`,
    logo_url: null,
    address: "Tevragh Zeina, Nouakchott",
    phone: "36123456",
    whatsapp: "36123456",
    whatsapp_url: "https://wa.me/22236123456",
    theme: { code: "classique", layout: "GRID" },
    primary_color: "#7C2D5B",
    accent_color: "#D4A52A",
    categories: [],
    has_multiple_categories: false,
    has_uncategorized_products: false,
    price_range: { min: 500, max: 45000 },
    products_count: 12,
    ...overrides,
  };
}

/** Produit d'une boutique (`results` de `GET /public/shops/{slug}/products/`). */
export function makePublicProduct(overrides: Partial<PublicProduct> = {}): PublicProduct {
  const id = nextId();
  return {
    id,
    name: `Produit ${id}`,
    price: 2500,
    image_url: `http://localhost:8000/media/products/p${id}.webp`,
    thumbnail_url: `http://localhost:8000/media/products/p${id}_thumb.webp`,
    category: null,
    ...overrides,
  };
}

/** Fiche d'un produit (`GET /public/shops/{slug}/products/{id}/`) : comme le produit, plus la description. */
export function makePublicProductDetail(
  overrides: Partial<PublicProductDetail> = {},
): PublicProductDetail {
  return {
    ...makePublicProduct(),
    description: "Tissu de qualité, coutures soignées, disponible en plusieurs teintes.",
    ...overrides,
  };
}

/** Page paginée de produits (`{count, next, previous, results}`). */
export function makePublicProductPage(
  results: PublicProduct[],
  overrides: Partial<PaginatedPublicProductList> = {},
): PaginatedPublicProductList {
  return { count: results.length, next: null, previous: null, results, ...overrides };
}

/** Page paginée de boutiques (`{count, next, previous, results}`). */
export function makePublicShopPage(
  results: PublicShopCard[],
  overrides: Partial<PaginatedPublicShopCardList> = {},
): PaginatedPublicShopCardList {
  return { count: results.length, next: null, previous: null, results, ...overrides };
}

/** Ligne recalculée d'un devis de panier (`CartQuoteLine`). */
export function makeCartQuoteLine(overrides: Partial<CartQuoteLine> = {}): CartQuoteLine {
  const id = overrides.product_id ?? nextId();
  const unitPrice = overrides.unit_price ?? 2500;
  const quantity = overrides.quantity ?? 1;
  return {
    product_id: id,
    name: `Produit ${id}`,
    thumbnail_url: `http://localhost:8000/media/products/p${id}_thumb.webp`,
    unit_price: unitPrice,
    quantity,
    line_total: unitPrice * quantity,
    ...overrides,
  };
}

/** Banque d'encaissement d'une boutique (`CartBank`). */
export function makeCartBank(overrides: Partial<CartBank> = {}): CartBank {
  const id = overrides.id ?? nextId();
  return { id, bank_name: `Banque ${id}`, payment_code: `220${id}0000`, ...overrides };
}

/**
 * Devis d'un panier (`POST /public/shops/{slug}/cart/quote/`). Le total, l'acompte et le total par
 * ligne sont calculés depuis les lignes passées, pour des tests cohérents sans les répéter.
 */
export function makeCartQuote(overrides: Partial<CartQuote> = {}): CartQuote {
  const items = overrides.items ?? [makeCartQuoteLine()];
  const total = items.reduce((sum, line) => sum + line.line_total, 0);
  const depositPercent = overrides.deposit_percent ?? 40;
  return {
    items,
    unavailable_product_ids: [],
    total_amount: total,
    deposit_percent: depositPercent,
    deposit_amount: Math.ceil((total * depositPercent) / 100),
    banks: [makeCartBank()],
    shop: { name: "Aicha Mode", phone: "36123456", whatsapp: "36123456" },
    ...overrides,
  };
}

/** Commande créée (`201` de `POST /public/shops/{slug}/orders/`). */
export function makeOrderCreated(overrides: Partial<OrderCreated> = {}): OrderCreated {
  const total = overrides.total_amount ?? 5000;
  const paid = overrides.amount_paid ?? 2000;
  return {
    reference: "CMD-2026-000042",
    status: "SUBMITTED",
    total_amount: total,
    deposit_required: 2000,
    amount_paid: paid,
    remaining_amount: total - paid,
    created_at: "2026-12-18T10:00:00+00:00",
    shop: {
      name: "Aicha Mode",
      phone: "36123456",
      whatsapp: "36123456",
      whatsapp_url: "https://wa.me/22236123456",
    },
    ...overrides,
  };
}

/** Commande suivie (`results` de `POST /public/orders/track/`). */
export function makeTrackedOrder(overrides: Partial<TrackedOrder> = {}): TrackedOrder {
  const total = overrides.total_amount ?? 5000;
  return {
    reference: "CMD-2026-000042",
    status: "SUBMITTED",
    rejection_reason: "",
    total_amount: total,
    amount_paid: 2000,
    created_at: "2026-12-18T10:00:00+00:00",
    updated_at: "2026-12-18T10:00:00+00:00",
    shop: {
      name: "Aicha Mode",
      slug: "aicha-mode",
      phone: "36123456",
      whatsapp_url: "https://wa.me/22236123456",
    },
    ...overrides,
  };
}

/** Réponse du suivi de commandes (`TrackResponse`). */
export function makeTrackResponse(results: TrackedOrder[] = [makeTrackedOrder()]): TrackResponse {
  return { results };
}

/** Corps d'erreur au format de l'API (03-reference-api.md §0.4). */
export function apiErrorBody(code: string, details: Record<string, unknown> = {}, message = code) {
  return { error: { code, message, details } };
}
