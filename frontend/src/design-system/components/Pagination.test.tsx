import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { pageCount, visiblePages } from "./pageRange";
import { Pagination } from "./Pagination";

describe("pageRange", () => {
  it("nombre de pages et pages visibles avec coupures", () => {
    expect(pageCount(69, 20)).toBe(4);
    expect(pageCount(0, 20)).toBe(1);
    expect(visiblePages(1, 4)).toEqual([1, 2, 3, 4]);
    expect(visiblePages(6, 12)).toEqual([1, null, 5, 6, 7, null, 12]);
    expect(visiblePages(1, 12)).toEqual([1, 2, 3, 4, null, 12]);
    expect(visiblePages(12, 12)).toEqual([1, null, 9, 10, 11, 12]);
  });
});

describe("Pagination", () => {
  it("« 1 à 20 sur 69 », page courante annoncée, précédente désactivée (previous: null)", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const { container } = await renderWithProviders(
      <Pagination
        page={1}
        pageSize={20}
        data={{ count: 69, next: "/api/x/?page=2", previous: null }}
        onPageChange={onPageChange}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
    expect(screen.getByText("1 à 20 sur 69")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Page précédente" })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Page suivante" }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    await user.click(screen.getByRole("button", { name: "Page 4" }));
    expect(onPageChange).toHaveBeenLastCalledWith(4);
  });

  it("dernière page (next: null) : « 61 à 69 sur 69 », suivante désactivée ; clavier", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    await renderWithProviders(
      <Pagination
        page={4}
        pageSize={20}
        data={{ count: 69, next: null, previous: "/api/x/?page=3" }}
        onPageChange={onPageChange}
      />,
    );
    expect(screen.getByText("61 à 69 sur 69")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page suivante" })).toBeDisabled();
    screen.getByRole("button", { name: "Page précédente" }).focus();
    await user.keyboard("{Enter}");
    expect(onPageChange).toHaveBeenLastCalledWith(3);
  });

  it("liste vide ; en arabe, chiffres latins et flèches retournées", async () => {
    const { rerender } = await renderWithProviders(
      <Pagination
        page={1}
        pageSize={20}
        data={{ count: 0, next: null, previous: null }}
        onPageChange={() => {}}
      />,
    );
    expect(screen.getByText("Aucun élément")).toBeInTheDocument();
    rerender(
      <Pagination
        page={6}
        pageSize={10}
        data={{ count: 1200, next: "n", previous: "p" }}
        onPageChange={() => {}}
      />,
    );
    expect(screen.getByText(/51 à 60 sur 1\s?200/)).toBeInTheDocument();
    expect(screen.getAllByText("…")).toHaveLength(2);
  });

  it("en arabe", async () => {
    await renderWithProviders(
      <Pagination
        page={2}
        pageSize={20}
        data={{ count: 69, next: "n", previous: "p" }}
        onPageChange={() => {}}
      />,
      { lang: "ar" },
    );
    expect(screen.getByText("21 إلى 40 من 69")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "الصفحة السابقة" }).querySelector("svg")).toHaveClass(
      "rtl:-scale-x-100",
    );
    expect(screen.getByRole("button", { name: "الصفحة 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
