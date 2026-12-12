/** Réponse paginée de l'API (référence §0.6) : `{ count, next, previous, results }`. */
export interface PageInfo {
  count: number;
  next: string | null;
  previous: string | null;
}

/** Nombre de pages (au moins 1). */
export function pageCount(count: number, pageSize: number): number {
  return Math.max(1, Math.ceil(count / pageSize));
}

/**
 * Pages à afficher : la première, la dernière, la courante et ses voisines ; `null` marque une
 * coupure (« … »). Exemple : page 6 sur 12 → 1 … 5 6 7 … 12.
 */
export function visiblePages(current: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((page) => pages.add(page));
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result: (number | null)[] = [];
  for (const page of sorted) {
    const previous = result.at(-1);
    if (typeof previous === "number" && page - previous > 1) result.push(null);
    result.push(page);
  }
  return result;
}
