import { describe, expect, it } from "vitest";

import { i18n } from "@/shared/i18n";

import { FEATURE_NAMESPACES, featureNamespaceLoaders } from "./i18n";

describe("traductions des fonctionnalités", () => {
  it("associe chaque dossier de fonctionnalité à son espace de noms", () => {
    expect(FEATURE_NAMESPACES).toEqual(
      expect.arrayContaining(["admin", "public-shops", "shop-auth", "notifications"]),
    );
  });

  it("charge le fichier de la langue demandée et ignore les autres fichiers", async () => {
    const loaders = featureNamespaceLoaders({
      "../features/demo/locales/fr.json": () => Promise.resolve({ default: { titre: "Démo" } }),
      "../features/demo/locales/en.json": () => Promise.resolve({ default: { titre: "Demo" } }),
      "../features/demo/autre.json": () => Promise.resolve({ default: {} }),
    });
    expect(Object.keys(loaders)).toEqual(["demo"]);
    await expect(loaders.demo?.("fr")).resolves.toEqual({ titre: "Démo" });
    await expect(loaders.demo?.("ar")).rejects.toThrow("demo");
  });

  it("charge un espace de noms à la demande dans la langue active", async () => {
    await i18n.changeLanguage("ar");
    await i18n.loadNamespaces("shop-orders");
    expect(i18n.getResource("ar", "shop-orders", "titles.orders")).toBe("الطلبات");
  });
});
