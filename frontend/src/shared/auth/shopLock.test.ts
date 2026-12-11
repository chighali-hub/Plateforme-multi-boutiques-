import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/api/errors";
import { makeShopUser } from "@/test/factories";

import {
  clearShopLock,
  readShopLock,
  SHOP_LOCK_PATHS,
  SHOP_LOCK_STORAGE_KEY,
  shopLockFromError,
  storeShopLock,
} from "./shopLock";
import { isShopState, onboardingStepOf, shopStateOf } from "./shopState";

describe("boutique expirée ou bloquée", () => {
  it("garde seulement les details attendus", () => {
    const error = new ApiError({
      status: 403,
      code: "SHOP_BLOCKED",
      details: { admin_whatsapp: "22334455", whatsapp_url: "https://wa.me/1", piege: "<b>" },
    });
    expect(shopLockFromError(error)).toEqual({
      code: "SHOP_BLOCKED",
      details: { admin_whatsapp: "22334455", whatsapp_url: "https://wa.me/1" },
    });
    expect(shopLockFromError(new ApiError({ status: 404, code: "NOT_FOUND" }))).toBeNull();
  });

  it("enregistre, relit et efface dans sessionStorage", () => {
    storeShopLock({ code: "SHOP_EXPIRED", details: { expired_at: "2026-12-20" } });
    expect(readShopLock()).toEqual({ code: "SHOP_EXPIRED", details: { expired_at: "2026-12-20" } });
    clearShopLock();
    expect(readShopLock()).toBeNull();
  });

  it("ignore une valeur stockée invalide", () => {
    for (const raw of ["pas du json", "null", '{"code":"AUTRE"}']) {
      window.sessionStorage.setItem(SHOP_LOCK_STORAGE_KEY, raw);
      expect(readShopLock()).toBeNull();
    }
    window.sessionStorage.setItem(SHOP_LOCK_STORAGE_KEY, '{"code":"SHOP_BLOCKED","details":3}');
    expect(readShopLock()).toEqual({ code: "SHOP_BLOCKED", details: {} });
  });

  it("associe chaque code à sa page", () => {
    expect(SHOP_LOCK_PATHS).toEqual({
      SHOP_EXPIRED: "/compte-expire",
      SHOP_BLOCKED: "/compte-bloque",
    });
  });
});

describe("état de la boutique", () => {
  it("ramène UserShop.state aux valeurs de StateEnum", () => {
    expect(shopStateOf(makeShopUser({ state: "PENDING" }))).toBe("PENDING");
    expect(shopStateOf(makeShopUser({ state: "INCONNU" }))).toBeNull();
    expect(shopStateOf(null)).toBeNull();
    expect(isShopState("BLOCKED")).toBe(true);
  });

  it("lit l'étape d'onboarding", () => {
    expect(onboardingStepOf(makeShopUser({ onboarding_step: "ACCEPT_TERMS" }))).toBe(
      "ACCEPT_TERMS",
    );
    expect(onboardingStepOf(null)).toBeNull();
  });
});
