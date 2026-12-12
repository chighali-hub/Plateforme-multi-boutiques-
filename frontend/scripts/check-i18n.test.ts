// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

import { checkTranslations, compareTranslations } from "./check-i18n.mjs";

describe("compareTranslations", () => {
  it("accepte deux fichiers aux clés identiques", () => {
    expect(compareTranslations({ a: { b: "x" } }, { a: { b: "س" } }, "f")).toEqual([]);
  });

  it("signale une clé absente dans l'une ou l'autre langue", () => {
    expect(compareTranslations({ a: "x", b: "y" }, { a: "س", c: "ص" }, "f")).toEqual([
      "f : clé absente en arabe : b",
      "f : clé absente en français : c",
    ]);
  });

  it("compare les pluriels sans tenir compte du nombre de formes", () => {
    const fr = {
      items_one: "{{count}} produit",
      items_many: "{{count}} de produits",
      items_other: "{{count}} produits",
    };
    const ar = {
      items_zero: "لا منتجات",
      items_one: "منتج واحد",
      items_two: "منتجان",
      items_few: "{{count}} منتجات",
      items_many: "{{count}} منتجًا",
      items_other: "{{count}} منتج",
    };
    expect(compareTranslations(fr, ar, "f")).toEqual([]);
  });

  it("accepte _zero dans les deux langues", () => {
    const fr = {
      d_zero: "aujourd'hui",
      d_one: "1 j",
      d_many: "{{count}} j",
      d_other: "{{count}} j",
    };
    const ar = {
      d_zero: "اليوم",
      d_one: "يوم",
      d_two: "يومان",
      d_few: "{{count}} أيام",
      d_many: "{{count}} يومًا",
      d_other: "{{count}} يوم",
    };
    expect(compareTranslations(fr, ar, "f")).toEqual([]);
  });

  it("signale une forme plurielle absente ou inutile", () => {
    const fr = { d_one: "1 j", d_two: "2 j", d_other: "{{count}} j" };
    const ar = { d_one: "يوم", d_other: "{{count}} يوم" };
    expect(compareTranslations(fr, ar, "f")).toEqual([
      "f : formes plurielles absentes en français : d (many)",
      "f : formes plurielles inutiles en français : d (two)",
      "f : formes plurielles absentes en arabe : d (zero, two, few, many)",
    ]);
  });

  it("signale une valeur vide", () => {
    expect(compareTranslations({ a: "" }, { a: "س" }, "f")).toEqual([
      "f : valeur vide en français : a",
    ]);
  });
});

describe("checkTranslations", () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  function write(path: string, content: unknown) {
    if (!dir) throw new Error("dossier temporaire absent");
    const file = join(dir, path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, JSON.stringify(content));
  }

  it("vérifie les textes communs et ceux de chaque fonctionnalité", () => {
    dir = mkdtempSync(join(tmpdir(), "i18n-"));
    write("shared/i18n/fr/common.json", { a: "x" });
    write("shared/i18n/ar/common.json", { a: "س" });
    write("features/cart/locales/fr.json", { t: "x", u: "y" });
    write("features/cart/locales/ar.json", { t: "س" });
    write("features/orders/locales/fr.json", { t: "x" });
    expect(checkTranslations(dir)).toEqual({
      checked: 3,
      problems: [
        "features/cart/locales/fr.json : clé absente en arabe : u",
        "features/orders/locales/fr.json : le fichier français ou arabe correspondant est absent",
      ],
    });
  });

  it("vérifie aussi les textes du design system (page /_design)", () => {
    dir = mkdtempSync(join(tmpdir(), "i18n-"));
    write("design-system/showcase/locales/fr.json", { titre: "x", aide: "y" });
    write("design-system/showcase/locales/ar.json", { titre: "س" });
    write("design-system/components/Button.tsx", "");
    expect(checkTranslations(dir)).toEqual({
      checked: 1,
      problems: ["design-system/showcase/locales/fr.json : clé absente en arabe : aide"],
    });
  });

  it("ne trouve aucun problème dans les traductions du projet", () => {
    const srcDir = fileURLToPath(new URL("../src/", import.meta.url));
    expect(checkTranslations(srcDir).problems).toEqual([]);
  });
});
