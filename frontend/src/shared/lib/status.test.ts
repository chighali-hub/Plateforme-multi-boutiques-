import { describe, expect, it } from "vitest";

import { i18n } from "@/shared/i18n";

import {
  ORDER_STATUSES,
  PRODUCT_STATUSES,
  productStatusOf,
  SHOP_STATUSES,
  shopStatusEntry,
} from "./status";

describe("dictionnaire des états", () => {
  it("tonalités Oasis de 09 §2.6 et Registre de 09 §16", () => {
    expect(SHOP_STATUSES.EXPIRED).toMatchObject({ tone: "danger-outline", adminTone: "neutral" });
    expect(SHOP_STATUSES.BLOCKED).toMatchObject({ tone: "neutral-solid", adminTone: "danger" });
    expect(ORDER_STATUSES.DELIVERED.tone).toBe("success-solid");
    expect(ORDER_STATUSES.CONFIRMED.tone).toBe("primary");
    expect(PRODUCT_STATUSES.UNAVAILABLE.adminTone).toBe("neutral");
  });

  it("chaque libellé existe en français et en arabe", () => {
    const entries = [
      ...Object.values(ORDER_STATUSES),
      ...Object.values(SHOP_STATUSES),
      ...Object.values(PRODUCT_STATUSES),
      shopStatusEntry("ACTIVE", 3),
    ];
    for (const language of ["fr", "ar"]) {
      const t = i18n.getFixedT(language, "common");
      for (const { labelKey } of entries) {
        // `count` : « Expire dans N j » n'existe qu'en formes plurielles.
        expect(i18n.exists(labelKey, { lng: language, ns: "common", count: 3 }), labelKey).toBe(
          true,
        );
        expect(t(labelKey, { count: 3 })).not.toBe(labelKey);
      }
    }
  });

  it("boutique active : « Expire dans N j » à 7 jours ou moins", () => {
    expect(shopStatusEntry("ACTIVE", 8).labelKey).toBe("status.shop.ACTIVE");
    expect(shopStatusEntry("ACTIVE", 7).labelKey).toBe("status.shop.expiring");
    expect(shopStatusEntry("ACTIVE", 0).tone).toBe("warning");
    expect(shopStatusEntry("ACTIVE", null).labelKey).toBe("status.shop.ACTIVE");
    expect(shopStatusEntry("EXPIRED", 0).labelKey).toBe("status.shop.EXPIRED");
  });

  it("produit indisponible avant publié", () => {
    expect(productStatusOf({ status: "PUBLISHED", is_available: false })).toBe("UNAVAILABLE");
    expect(productStatusOf({ status: "PUBLISHED", is_available: true })).toBe("PUBLISHED");
    expect(productStatusOf({ status: "DRAFT", is_available: true })).toBe("DRAFT");
  });

  it("un brouillon indisponible reste un brouillon", () => {
    expect(productStatusOf({ status: "DRAFT", is_available: false })).toBe("DRAFT");
  });
});
