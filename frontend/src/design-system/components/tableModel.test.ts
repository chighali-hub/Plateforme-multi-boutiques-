import { describe, expect, it } from "vitest";

import {
  ariaSort,
  isInteractiveTarget,
  nextSort,
  pageSelection,
  toggleAll,
  toggleOne,
} from "./tableModel";

describe("modèle du DataTable", () => {
  it("tri : croissant d'abord, bascule sur la même colonne, aria-sort", () => {
    expect(nextSort(null, "name")).toEqual({ column: "name", direction: "asc" });
    expect(nextSort({ column: "name", direction: "asc" }, "name").direction).toBe("desc");
    expect(nextSort({ column: "name", direction: "desc" }, "name").direction).toBe("asc");
    expect(nextSort({ column: "name", direction: "desc" }, "price")).toEqual({
      column: "price",
      direction: "asc",
    });
    expect(ariaSort({ column: "name", direction: "desc" }, "name")).toBe("descending");
    expect(ariaSort({ column: "name", direction: "asc" }, "price")).toBeUndefined();
    expect(ariaSort(undefined, "price")).toBeUndefined();
  });

  it("sélection de la page : aucune, partielle, complète ; bascules", () => {
    const ids = [1, 2, 3];
    expect(pageSelection(ids, new Set())).toBe("none");
    expect(pageSelection(ids, new Set([2, 9]))).toBe("some");
    expect(pageSelection(ids, new Set([1, 2, 3]))).toBe("all");
    // Les lignes d'autres pages restent sélectionnées.
    expect([...toggleAll(ids, new Set([9]))].sort()).toEqual([1, 2, 3, 9]);
    expect([...toggleAll(ids, new Set([1, 2, 3, 9]))]).toEqual([9]);
    expect([...toggleOne(2, new Set([1]))]).toEqual([1, 2]);
    expect([...toggleOne(1, new Set([1]))]).toEqual([]);
  });

  it("élément interactif d'une ligne", () => {
    const cell = document.createElement("td");
    cell.innerHTML = "<span>Texte</span><button><svg></svg></button>";
    expect(isInteractiveTarget(cell.querySelector("span"))).toBe(false);
    expect(isInteractiveTarget(cell.querySelector("svg"))).toBe(true);
    expect(isInteractiveTarget(null)).toBe(false);
  });
});
