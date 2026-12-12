import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSort,
  type RowId,
} from "@/design-system/components/DataTable";
import { PhoneLink } from "@/design-system/components/PhoneLink";
import { Price } from "@/design-system/components/Price";
import { StatusBadge } from "@/design-system/components/StatusBadge";
import { Switch } from "@/design-system/components/Switch";
import { toast } from "@/design-system/components/toast";

import { DEMO_SHOPS, type DemoShop } from "./demoShops";

const PAGE_SIZE = 5;

type SortKey = "name" | "products" | "revenue";

function compare(a: DemoShop, b: DemoShop, key: SortKey): number {
  return key === "name" ? a.name.localeCompare(b.name, "fr") : a[key] - b[key];
}

/**
 * `DataTable` d'essai : tri, sélection et actions groupées, ligne cliquable, pagination de 5
 * lignes (réponse simulée `{count, next, previous}`), chargement et état vide à la demande.
 */
export function TableGallery() {
  const { t } = useTranslation("design");
  const [sort, setSort] = useState<DataTableSort | null>(null);
  const [selected, setSelected] = useState<Set<RowId>>(new Set());
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);

  const all = empty ? [] : DEMO_SHOPS;
  const sorted = sort
    ? [...all].sort((a, b) => {
        const order = compare(a, b, sort.column as SortKey);
        return sort.direction === "asc" ? order : -order;
      })
    : all;
  const last = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const rows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: DataTableColumn<DemoShop>[] = [
    {
      id: "name",
      header: t("partD.table.name"),
      cell: (shop) => (
        <span className="flex flex-col">
          <span>{shop.name}</span>
          <span className="text-xs font-normal text-text-secondary">{shop.owner}</span>
        </span>
      ),
      sortable: true,
      primary: true,
    },
    {
      id: "state",
      header: t("partD.table.state"),
      cell: (shop) => <StatusBadge kind="shop" status={shop.state} daysLeft={shop.daysLeft} />,
    },
    {
      id: "phone",
      header: t("partD.table.phone"),
      cell: (shop) => <PhoneLink phone={shop.phone} icon={false} />,
    },
    {
      id: "products",
      header: t("partD.table.products"),
      cell: (shop) => shop.products,
      sortable: true,
      align: "end",
    },
    {
      id: "revenue",
      header: t("partD.table.revenue"),
      cell: (shop) => <Price amount={shop.revenue} />,
      sortable: true,
      align: "end",
    },
  ];

  const changeSort = (next: DataTableSort) => {
    setSort(next);
    setPage(1);
  };
  const bulk = (message: "validated" | "blocked", ids: RowId[]) => {
    toast.success(t(`partD.table.${message}`, { count: ids.length }));
    setSelected(new Set());
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-6">
        <Switch
          label={t("partD.table.loading")}
          checked={loading}
          onChange={(event) => setLoading(event.target.checked)}
        />
        <Switch
          label={t("partD.table.empty")}
          checked={empty}
          onChange={(event) => {
            setEmpty(event.target.checked);
            setPage(1);
          }}
        />
      </div>
      <DataTable
        caption={t("partD.table.caption")}
        columns={columns}
        rows={rows}
        getRowId={(shop) => shop.id}
        getRowLabel={(shop) => shop.name}
        sort={sort}
        onSortChange={changeSort}
        selectedIds={selected}
        onSelectionChange={setSelected}
        bulkActions={(ids) => (
          <>
            <Button size="sm" onClick={() => bulk("validated", ids)}>
              {t("partD.table.validate")}
            </Button>
            <Button size="sm" variant="danger" onClick={() => bulk("blocked", ids)}>
              {t("partD.table.block")}
            </Button>
          </>
        )}
        rowAction={(shop) => ({
          to: `/_design?boutique=${shop.id}`,
          label: t("partD.table.open", { name: shop.name }),
        })}
        loading={loading}
        empty={t("partD.table.emptyText")}
        pagination={{
          page,
          pageSize: PAGE_SIZE,
          data: {
            count: sorted.length,
            next: page < last ? `?page=${page + 1}` : null,
            previous: page > 1 ? `?page=${page - 1}` : null,
          },
          onPageChange: setPage,
        }}
      />
    </div>
  );
}
