import { cva } from "class-variance-authority";
import { describe, expect, it } from "vitest";

import { cn } from "./cn";

describe("cn", () => {
  it("garde la dernière classe quand deux classes sont en conflit", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
    expect(cn("text-sm text-muted", "text-lg")).toBe("text-muted text-lg");
  });

  it("ignore les valeurs fausses et accepte objets et tableaux", () => {
    const isActive = true;
    const isDisabled = false;
    expect(
      cn("rounded-md", isDisabled && "opacity-50", null, undefined, [
        "gap-2",
        { "font-semibold": isActive },
      ]),
    ).toBe("rounded-md gap-2 font-semibold");
  });

  it("fusionne les propriétés logiques ms-/me-/ps-/pe-", () => {
    expect(cn("ms-2 me-2", "ms-4")).toBe("me-2 ms-4");
    expect(cn("ps-3", "pe-1", "ps-6")).toBe("pe-1 ps-6");
  });

  it("garde les classes des rôles du design system distinctes des tailles de texte", () => {
    expect(cn("bg-surface text-text", "bg-primary text-primary-fg")).toBe(
      "bg-primary text-primary-fg",
    );
  });

  it("combine les variantes cva avec une classe ajoutée par l'appelant", () => {
    const badge = cva("rounded-full px-2 text-xs", {
      variants: { tone: { success: "bg-success", danger: "bg-danger" } },
      defaultVariants: { tone: "success" },
    });
    expect(cn(badge({ tone: "danger" }), "px-3")).toBe("rounded-full text-xs bg-danger px-3");
  });

  it("renvoie une chaîne vide sans argument", () => {
    expect(cn()).toBe("");
  });
});
