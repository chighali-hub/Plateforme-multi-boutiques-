import { describe, expect, it } from "vitest";

import { ADMIN_BASE_PATH, adminPath, isWithin, normalizeBasePath, shopPath } from "./paths";
import { loginWithNext, safeNextPath } from "./safeRedirect";

const HOME = "/espace-boutique";

describe("paramètre next", () => {
  it.each(["/espace-boutique/commandes", "/espace-boutique/commandes?statut=SUBMITTED#haut", "/"])(
    "accepte le chemin interne %s",
    (path) => {
      expect(safeNextPath(path, HOME)).toBe(path);
    },
  );

  it.each([
    "https://site.externe/piege",
    "//site.externe/piege",
    "/\\site.externe",
    "javascript:alert(1)",
    "espace-boutique",
    "/\t/site.externe",
    "/\n/site.externe",
    "",
  ])("refuse %j", (path) => {
    expect(safeNextPath(path, HOME)).toBe(HOME);
  });

  it("refuse l'absence de valeur", () => {
    expect(safeNextPath(null, HOME)).toBe(HOME);
    expect(safeNextPath(undefined, HOME)).toBe(HOME);
  });

  it("construit le lien de connexion avec next encodé", () => {
    expect(loginWithNext("/connexion", "/espace-boutique/commandes?page=2")).toBe(
      "/connexion?next=%2Fespace-boutique%2Fcommandes%3Fpage%3D2",
    );
  });
});

describe("préfixes des espaces", () => {
  it("utilise /espace-admin par défaut", () => {
    expect(ADMIN_BASE_PATH).toBe("/espace-admin");
    expect(adminPath()).toBe("/espace-admin");
    expect(adminPath("boutiques")).toBe("/espace-admin/boutiques");
    expect(shopPath("/commandes")).toBe("/espace-boutique/commandes");
  });

  it("normalise le préfixe configuré", () => {
    expect(normalizeBasePath("/gestion-7f3a/")).toBe("/gestion-7f3a");
    expect(normalizeBasePath("/a/b")).toBe("/a/b");
    expect(normalizeBasePath("/")).toBe("/espace-admin");
    expect(normalizeBasePath("gestion")).toBe("/espace-admin");
    expect(normalizeBasePath("//externe")).toBe("/espace-admin");
    expect(normalizeBasePath(undefined)).toBe("/espace-admin");
  });

  it("reconnaît les chemins d'un espace", () => {
    expect(isWithin("/espace-boutique", "/espace-boutique")).toBe(true);
    expect(isWithin("/espace-boutique/commandes", "/espace-boutique")).toBe(true);
    expect(isWithin("/espace-boutiques", "/espace-boutique")).toBe(false);
  });
});
