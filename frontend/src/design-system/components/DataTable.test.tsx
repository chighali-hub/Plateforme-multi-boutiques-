import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Button } from "./Button";
import {
  DataTable,
  type DataTableColumn,
  type DataTableProps,
  type DataTableSort,
  type RowId,
  TABLE_MEDIA_QUERY,
} from "./DataTable";
import { Price } from "./Price";
import { SpaceRoot } from "./SpaceRoot";

interface Shop {
  id: number;
  name: string;
  owner: string;
  revenue: number;
}

const SHOPS: Shop[] = [
  { id: 1, name: "Aïcha Mode", owner: "Aïcha Mint Ahmed", revenue: 125000 },
  { id: 2, name: "TechShop", owner: "Sidi Ould Cheikh", revenue: 98000 },
  { id: 3, name: "Épices du Sahel", owner: "Mariem Sall", revenue: 4500 },
];

const COLUMNS: DataTableColumn<Shop>[] = [
  { id: "name", header: "Boutique", cell: (shop) => shop.name, sortable: true, primary: true },
  { id: "owner", header: "Propriétaire", cell: (shop) => shop.owner },
  {
    id: "revenue",
    header: "Revenu",
    cell: (shop) => <Price amount={shop.revenue} />,
    sortable: true,
    align: "end",
  },
];

/** Écran d'ordinateur : le tableau remplace les cartes. */
function wideScreen() {
  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) =>
      ({
        matches: query === TABLE_MEDIA_QUERY,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

type DemoProps = Partial<DataTableProps<Shop>>;

/** Tableau relié à un état de tri et de sélection, comme une page de liste. */
function Demo(props: DemoProps) {
  const [sort, setSort] = useState<DataTableSort | null>(null);
  const [selected, setSelected] = useState<Set<RowId>>(new Set());
  return (
    <DataTable
      caption="Boutiques"
      columns={COLUMNS}
      rows={SHOPS}
      getRowId={(shop) => shop.id}
      getRowLabel={(shop) => shop.name}
      sort={sort}
      onSortChange={setSort}
      selectedIds={selected}
      onSelectionChange={setSelected}
      bulkActions={(ids) => <Button size="sm">Bloquer ({ids.length})</Button>}
      rowAction={(shop) => ({
        to: `/boutiques/${shop.id}`,
        label: `Ouvrir la fiche de ${shop.name}`,
      })}
      {...props}
    />
  );
}

describe("DataTable : tableau (ordinateur)", () => {
  it("tableau natif : légende, en-têtes de colonne et de ligne, montants en fin", async () => {
    wideScreen();
    await renderWithProviders(<Demo />);
    const table = screen.getByRole("table", { name: "Boutiques" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Tout sélectionner", "Boutique", "Propriétaire", "Revenu", "Actions"]);
    expect(within(table).getByRole("rowheader", { name: "TechShop" })).toBeVisible();
    const amount = within(table).getByText("125 000 MRU").closest("td");
    expect(amount?.className).toContain("text-end");
    expect(amount?.className).toContain("tabular-nums");
  });

  it("tri par en-tête : aria-sort, croissant puis décroissant", async () => {
    wideScreen();
    const user = userEvent.setup();
    await renderWithProviders(<Demo />);
    const header = () => screen.getByRole("columnheader", { name: /Revenu/ });
    expect(header()).not.toHaveAttribute("aria-sort");
    await user.click(within(header()).getByRole("button", { name: "Revenu" }));
    expect(header()).toHaveAttribute("aria-sort", "ascending");
    within(header()).getByRole("button").focus();
    await user.keyboard("{Enter}");
    expect(header()).toHaveAttribute("aria-sort", "descending");
    await user.click(screen.getByRole("button", { name: "Boutique" }));
    expect(header()).not.toHaveAttribute("aria-sort");
    expect(screen.getByRole("columnheader", { name: /Boutique/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
  });

  it("sélection : par ligne, état intermédiaire, tout sélectionner, actions groupées", async () => {
    wideScreen();
    const user = userEvent.setup();
    await renderWithProviders(<Demo />);
    const all = screen.getByRole("checkbox", { name: "Tout sélectionner" });
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Sélectionner TechShop" }));
    expect((all as HTMLInputElement).indeterminate).toBe(true);
    expect(all).not.toBeChecked();
    const bar = screen.getByRole("toolbar", { name: "Actions groupées" });
    expect(bar).toHaveTextContent("1 ligne sélectionnée");
    expect(within(bar).getByRole("button", { name: "Bloquer (1)" })).toBeVisible();
    // Nombre annoncé par une zone présente en permanence.
    expect(screen.getByText("1 ligne sélectionnée", { selector: "[aria-live]" })).toBeTruthy();
    expect(screen.getByRole("row", { name: /TechShop/ })).toHaveAttribute("data-selected");
    // Espace sur « tout sélectionner » : toutes les lignes.
    all.focus();
    await user.keyboard(" ");
    expect((all as HTMLInputElement).indeterminate).toBe(false);
    expect(all).toBeChecked();
    expect(bar).toHaveTextContent("3 lignes sélectionnées");
    await user.click(all);
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Sélectionner Aïcha Mode" }));
    await user.click(screen.getByRole("button", { name: "Tout désélectionner" }));
    expect(screen.getByRole("checkbox", { name: "Sélectionner Aïcha Mode" })).not.toBeChecked();
  });

  it("ligne cliquable vers la fiche, sauf sur la case ; lien textuel au clavier", async () => {
    wideScreen();
    const user = userEvent.setup();
    const { router } = await renderWithProviders(<Demo />);
    await user.click(screen.getByRole("checkbox", { name: "Sélectionner TechShop" }));
    expect(router.state.location.pathname).toBe("/");
    await user.click(screen.getByText("Sidi Ould Cheikh"));
    expect(router.state.location.pathname).toBe("/boutiques/2");
    screen.getByRole("link", { name: "Ouvrir la fiche de Aïcha Mode" }).focus();
    await user.keyboard("{Enter}");
    expect(router.state.location.pathname).toBe("/boutiques/1");
  });

  it("chargement : squelettes masqués, zone occupée, « Chargement… » lu", async () => {
    wideScreen();
    const { container } = await renderWithProviders(<Demo loading skeletonRows={4} />);
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Chargement…")).toHaveClass("sr-only");
    const body = container.querySelector("tbody");
    expect(body?.querySelectorAll("tr[aria-hidden=true]")).toHaveLength(4);
    expect(screen.queryByText("TechShop")).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Tout sélectionner" })).toBeDisabled();
  });

  it("état vide : texte par défaut, ou contenu donné", async () => {
    wideScreen();
    const { unmount } = await renderWithProviders(<Demo rows={[]} />);
    expect(screen.getByRole("cell", { name: "Aucune donnée" })).toHaveAttribute("colspan", "5");
    unmount();
    await renderWithProviders(<Demo rows={[]} empty="Aucun résultat pour ces filtres" />);
    expect(screen.getByText("Aucun résultat pour ces filtres")).toBeVisible();
  });

  it("variante registre dans l'espace administrateur (09 §18.1), ou demandée", async () => {
    wideScreen();
    const { container, unmount } = await renderWithProviders(
      <SpaceRoot space="admin">
        <Demo />
      </SpaceRoot>,
    );
    const root = container.querySelector("[data-variant]");
    expect(root).toHaveAttribute("data-variant", "registre");
    const header = screen.getByRole("columnheader", { name: /Propriétaire/ });
    expect(header.className).toContain("border-border-strong");
    expect(header.className).toContain("sticky");
    expect(screen.getByRole("row", { name: /TechShop/ }).className).toContain("h-10");
    unmount();
    const oasis = await renderWithProviders(<Demo variant="registre" />);
    expect(oasis.container.querySelector("[data-variant]")).toHaveAttribute(
      "data-variant",
      "registre",
    );
  });

  it("pagination de l'API sous le tableau", async () => {
    wideScreen();
    const onPageChange = vi.fn();
    await renderWithProviders(
      <Demo
        pagination={{
          page: 1,
          pageSize: 3,
          data: { count: 7, next: "?page=2", previous: null },
          onPageChange,
        }}
      />,
    );
    expect(screen.getByText("1 à 3 sur 7")).toBeVisible();
    await userEvent.setup().click(screen.getByRole("button", { name: "Page suivante" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("en arabe : textes traduits, montants en chiffres latins", async () => {
    wideScreen();
    const user = userEvent.setup();
    await renderWithProviders(<Demo />, { lang: "ar" });
    expect(screen.getByRole("checkbox", { name: "تحديد الكل" })).toBeVisible();
    await user.click(screen.getByRole("checkbox", { name: "تحديد TechShop" }));
    expect(screen.getByRole("toolbar", { name: "إجراءات جماعية" })).toHaveTextContent(
      "سطر واحد محدد",
    );
    expect(screen.getByText(/125\s000 MRU/)).toBeVisible();
  });

  it("aucune violation axe grave : clair et sombre, Oasis et Registre, sélection", async () => {
    wideScreen();
    for (const theme of ["light", "dark"] as const) {
      for (const space of ["shop", "admin"] as const) {
        const { container, unmount } = await renderWithProviders(
          <SpaceRoot space={space}>
            <Demo selectedIds={new Set([2])} />
          </SpaceRoot>,
          { theme },
        );
        expect(await axe(container)).toHaveNoViolations();
        unmount();
      }
    }
  });
});

describe("DataTable : cartes (téléphone)", () => {
  it("une carte par ligne : titre, paires libellé / valeur, lien de la fiche", async () => {
    await renderWithProviders(<Demo />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Boutiques" });
    const cards = within(list).getAllByRole("listitem");
    expect(cards).toHaveLength(3);
    const tech = cards[1] as HTMLElement;
    expect(within(tech).getByText("Propriétaire").tagName).toBe("DT");
    expect(within(tech).getByText("Sidi Ould Cheikh").tagName).toBe("DD");
    expect(within(tech).getByRole("link", { name: "Ouvrir la fiche de TechShop" })).toHaveAttribute(
      "href",
      "/boutiques/2",
    );
  });

  it("tri par la barre de boutons, sélection et actions groupées", async () => {
    const user = userEvent.setup();
    await renderWithProviders(<Demo />);
    const sortBar = screen.getByRole("group", { name: "Trier par" });
    const revenue = within(sortBar).getByRole("button", { name: "Revenu" });
    expect(revenue).toHaveAttribute("aria-pressed", "false");
    await user.click(revenue);
    expect(within(sortBar).getByRole("button", { name: "Revenu (croissant)" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(within(sortBar).getByRole("button", { name: /Revenu/ }));
    expect(within(sortBar).getByRole("button", { name: "Revenu (décroissant)" })).toBeVisible();
    await user.click(screen.getByRole("checkbox", { name: "Sélectionner Épices du Sahel" }));
    const all = screen.getByRole("checkbox", { name: "Tout sélectionner" });
    expect((all as HTMLInputElement).indeterminate).toBe(true);
    expect(screen.getByRole("toolbar")).toHaveTextContent("1 ligne sélectionnée");
  });

  it("chargement et état vide", async () => {
    const { unmount } = await renderWithProviders(<Demo loading />);
    expect(screen.queryByRole("list", { name: "Boutiques" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    unmount();
    await renderWithProviders(<Demo rows={[]} />);
    expect(screen.getByText("Aucune donnée")).toBeVisible();
  });

  it("aucune violation axe grave, clair et sombre, FR et AR", async () => {
    for (const theme of ["light", "dark"] as const) {
      for (const lang of ["fr", "ar"] as const) {
        const { container, unmount } = await renderWithProviders(<Demo />, { theme, lang });
        expect(await axe(container)).toHaveNoViolations();
        unmount();
      }
    }
  });
});
