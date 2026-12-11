import type { ShopStatus } from "@/shared/lib/status";

/** Boutique d'essai du tableau de la page /_design (noms propres : identiques en FR et AR). */
export interface DemoShop {
  id: number;
  name: string;
  owner: string;
  phone: string;
  state: ShopStatus;
  daysLeft: number | null;
  products: number;
  revenue: number;
}

const NAMES = [
  "Aïcha Mode",
  "TechShop",
  "Épices du Sahel",
  "Dar Lemhar",
  "Nouakchott Phones",
  "Voiles Zeina",
  "Atar Dattes",
  "Kiffa Couture",
  "Maison Oumou",
  "Rosso Électro",
  "Parfums Salma",
  "Chinguetti Livres",
  "Bijoux Khadija",
  "Sahara Sport",
  "Tiris Cosmétiques",
  "Banc d'Arguin",
  "Le Comptoir",
  "Adrar Artisanat",
  "Nouadhibou Marée",
  "Meknès Cuirs",
  "Zouérate Outils",
  "Sélibaby Tissus",
  "Boutique Fatimetou",
];

const OWNERS = [
  "Aïcha Mint Ahmed",
  "Sidi Ould Cheikh",
  "Mariem Sall",
  "Mohamed Lemine",
  "Oumou Diallo",
  "Zeina Mint Brahim",
];

const STATES: ShopStatus[] = ["ACTIVE", "PENDING", "ACTIVE", "EXPIRED", "ACTIVE", "BLOCKED"];

/** 23 boutiques reproductibles (aucun hasard : mêmes captures d'une fois sur l'autre). */
export const DEMO_SHOPS: DemoShop[] = NAMES.map((name, index) => {
  const state = STATES[index % STATES.length] ?? "ACTIVE";
  return {
    id: index + 1,
    name,
    owner: OWNERS[index % OWNERS.length] ?? "",
    phone: `${(index % 3) + 2}${String(6123456 + index * 1371).padStart(7, "0")}`,
    state,
    daysLeft: state === "ACTIVE" ? ([29, 4, 120, 2, 61][index % 5] ?? null) : null,
    products: (index * 37) % 300,
    revenue: ((index * 7919) % 150) * 1000,
  };
});
