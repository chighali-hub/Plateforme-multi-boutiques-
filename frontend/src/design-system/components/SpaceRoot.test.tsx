import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SpaceRoot } from "./SpaceRoot";
import { useSpaceContainer } from "./spaceContainer";

function Probe() {
  const container = useSpaceContainer();
  return <p>{container ? container.getAttribute("data-space") : "body"}</p>;
}

describe("SpaceRoot", () => {
  it("porte data-space et fournit son élément comme conteneur des portails", () => {
    render(
      <SpaceRoot space="admin" className="min-h-dvh">
        <Probe />
      </SpaceRoot>,
    );
    expect(screen.getByText("admin").parentElement).toHaveAttribute("data-space", "admin");
    expect(screen.getByText("admin").parentElement).toHaveClass("min-h-dvh");
  });

  it("hors d'un espace : pas de conteneur (portail dans body)", () => {
    render(<Probe />);
    expect(screen.getByText("body")).toBeInTheDocument();
  });
});
