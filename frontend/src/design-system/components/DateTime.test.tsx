import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { changeLanguage } from "@/shared/i18n";
import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { DateTime } from "./DateTime";

const INSTANT = "2026-12-11T14:05:00Z";

describe("DateTime", () => {
  it("affiche jour/mois/année dans un <time> à la valeur exacte", async () => {
    await renderWithProviders(<DateTime value={INSTANT} timeZone="UTC" className="text-muted" />);
    const time = screen.getByText("11/12/2026");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2026-12-11T14:05:00.000Z");
    expect(time).toHaveClass("tabular-nums", "text-muted");
  });

  it.each([
    ["long", "11 décembre 2026"],
    ["dateTime", "11 déc. 2026, 14:05"],
    ["time", "14:05"],
  ] as const)("forme %s", async (format, expected) => {
    await renderWithProviders(<DateTime value={INSTANT} format={format} timeZone="UTC" />);
    expect(screen.getByText(expected)).toBeVisible();
  });

  it("en arabe : chiffres latins et heure sur 24 heures, suit la langue", async () => {
    await renderWithProviders(<DateTime value={new Date(INSTANT)} format="time" timeZone="UTC" />, {
      lang: "ar",
    });
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
    expect(screen.getByText("14:05")).toBeVisible();
    await act(() => changeLanguage("fr"));
    expect(screen.getByText("14:05")).toBeVisible();
  });

  it("le mois long change de langue", async () => {
    await renderWithProviders(<DateTime value={INSTANT} format="long" timeZone="UTC" />);
    expect(screen.getByText("11 décembre 2026")).toBeVisible();
    await act(() => changeLanguage("ar"));
    expect(screen.queryByText("11 décembre 2026")).not.toBeInTheDocument();
    expect(screen.getByText(/^11 .+ 2026$/)).toBeVisible();
  });

  it("aucune violation axe grave", async () => {
    const { container } = await renderWithProviders(
      <p>
        <DateTime value={INSTANT} format="dateTime" />
      </p>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
