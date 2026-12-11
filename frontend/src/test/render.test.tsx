import { screen } from "@testing-library/react";
import { useLocation } from "react-router";
import { describe, expect, it } from "vitest";

import { LanguageSwitch } from "@/design-system/components/LanguageSwitch";
import { getSessionState, useSession } from "@/shared/auth";

import { makeShopUser } from "./factories";
import { renderWithProviders } from "./render";

function Probe() {
  const { pathname } = useLocation();
  const { status } = useSession();
  return <p>{`${pathname} ${status}`}</p>;
}

describe("renderWithProviders", () => {
  it("applique la route, la langue, le thème et la session", async () => {
    const user = makeShopUser();
    await renderWithProviders(
      <>
        <Probe />
        <LanguageSwitch />
      </>,
      { route: "/espace-boutique/commandes", lang: "ar", theme: "dark", session: user },
    );
    expect(screen.getByText("/espace-boutique/commandes authenticated")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Français" })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(getSessionState().user).toEqual(user);
  });

  it("visiteur par défaut sur / en français avec session: null", async () => {
    await renderWithProviders(<Probe />, { session: null });
    expect(screen.getByText("/ anonymous")).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("lang", "fr");
  });
});
