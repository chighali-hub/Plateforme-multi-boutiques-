import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Skeleton } from "./Skeleton";

describe("Skeleton", () => {
  it("est purement visuel (aria-hidden), sur le rôle surface-sunken", async () => {
    const { container } = await renderWithProviders(<Skeleton />);
    const shape = container.querySelector("span[aria-hidden='true']");
    expect(shape).toHaveClass("bg-surface-sunken", "h-4", "w-full", "rounded-md");
  });

  it.each([
    ["block", "rounded-xl"],
    ["circle", "rounded-full"],
  ] as const)("forme %s", async (shape, radius) => {
    const { container } = await renderWithProviders(<Skeleton shape={shape} className="size-16" />);
    expect(container.querySelector("span[aria-hidden='true']")).toHaveClass(radius, "size-16");
  });

  it("apparaît après 150 ms ; reflet supprimé avec « réduire les animations » et dans l'admin", async () => {
    const { container } = await renderWithProviders(<Skeleton />);
    const shape = container.querySelector("span[aria-hidden='true']");
    expect(shape).toHaveClass(
      "animate-appear",
      "after:animate-shimmer",
      "motion-reduce:after:hidden",
      "in-data-[space=admin]:after:hidden",
    );
  });

  it("aucune violation axe grave dans une zone en chargement (FR et AR)", async () => {
    for (const lang of ["fr", "ar"] as const) {
      const { container, unmount } = await renderWithProviders(
        <div aria-busy="true">
          <Skeleton shape="block" className="h-40" />
          <Skeleton />
          <span className="sr-only">…</span>
        </div>,
        { lang },
      );
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
