/** Numéros affichés, de 1 à `total`, avec `null` pour « … » : « 1 2 3 … 5 ». */
export function pageNumbers(current: number, total: number): (number | null)[] {
  const wanted = current <= 2 ? [1, 2, 3, total] : current >= total - 1 ? [1, total - 2, total - 1, total] : [1, current - 1, current, current + 1, total];
  const pages = [...new Set(wanted)].filter(page => page >= 1 && page <= total).sort((a, b) => a - b);
  return pages.flatMap((page, index) => (index > 0 && page - (pages[index - 1] ?? 0) > 1 ? [null, page] : [page]));
}
