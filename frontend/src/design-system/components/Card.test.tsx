import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Button } from "./Button";
import { Card } from "./Card";

describe("Card", () => {
  it("avec un titre : région nommée, description, action et pied", async () => {
    await renderWithProviders(
      <Card
        title="Dernières commandes"
        description="Les 5 commandes les plus récentes"
        actions={<Button size="sm">Voir tout</Button>}
        footer={<span>Mis à jour à 14:05</span>}
      >
        <p>Contenu</p>
      </Card>,
    );
    const region = screen.getByRole("region", { name: "Dernières commandes" });
    expect(screen.getByRole("heading", { level: 3, name: "Dernières commandes" })).toBeVisible();
    expect(region).toHaveTextContent("Les 5 commandes les plus récentes");
    expect(region).toContainElement(screen.getByRole("button", { name: "Voir tout" }));
    expect(screen.getByText("Mis à jour à 14:05")).toBeVisible();
  });

  it("sans titre : simple surface, sans région ni en-tête", async () => {
    const { container } = await renderWithProviders(<Card className="h-40">Contenu</Card>);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    const card = container.querySelector("div.h-40");
    expect(card).toHaveTextContent("Contenu");
    expect(card?.className).toContain("in-data-[space=admin]:shadow-none");
  });

  it("niveau de titre réglable", async () => {
    await renderWithProviders(
      <Card title="Profil" headingLevel={2}>
        x
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Profil" })).toBeVisible();
  });

  it("aucune violation axe grave, clair et sombre", async () => {
    for (const theme of ["light", "dark"] as const) {
      const { container, unmount } = await renderWithProviders(
        <Card title="Profil" description="Vos informations">
          x
        </Card>,
        { theme },
      );
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
