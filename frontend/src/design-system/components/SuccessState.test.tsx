import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { SpaceRoot } from "./SpaceRoot";
import { SuccessState } from "./SuccessState";

function checkPath(container: HTMLElement) {
  return container.querySelector("svg path");
}

describe("SuccessState", () => {
  it.each([
    ["fr", "Commande envoyée"],
    ["ar", "تم إرسال الطلب"],
  ] as const)("titre et coche décorative (%s)", async (lang, title) => {
    const { container } = await renderWithProviders(
      <SuccessState title={title} description="…" actions={<a href="/">Suite</a>} />,
      { lang },
    );
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("link", { name: "Suite" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("coche tracée en 480 ms, coupée avec « réduire les animations » et dans le Registre", async () => {
    const { container } = await renderWithProviders(<SuccessState title="Envoyé" />);
    const path = checkPath(container);
    expect(path).toHaveAttribute("pathLength", "1");
    expect(path).toHaveAttribute("stroke-dasharray", "1");
    expect(path).toHaveClass(
      "animate-check-draw",
      "motion-reduce:animate-none",
      "in-data-[space=admin]:animate-none",
    );
  });

  it("Registre : coche plus petite, sans animation", async () => {
    const { container } = await renderWithProviders(
      <SpaceRoot space="admin">
        <SuccessState title="Recharge enregistrée" />
      </SpaceRoot>,
    );
    expect(container.querySelector("svg")).toHaveClass("in-data-[space=admin]:size-14");
    expect(checkPath(container)?.closest("[data-space]")).toHaveAttribute("data-space", "admin");
  });

  it("une illustration remplace la coche ; annonce facultative (role=status)", async () => {
    const { container } = await renderWithProviders(
      <SuccessState announce title="Boutique soumise" illustration={<svg data-illustration />} />,
    );
    expect(container.querySelector("[data-illustration]")).toBeInTheDocument();
    expect(checkPath(container)).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Boutique soumise");
  });
});
