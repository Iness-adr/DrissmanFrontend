export type PageWindowItem = number | "ellipsis-start" | "ellipsis-end";

/**
 * Pages à afficher (indices à partir de 0, comme le paramètre `page` du contrat) : la première, la dernière,
 * la page courante et ses voisines, avec des points de suspension pour les trous.
 */
export function getPageWindow(currentPage: number, totalPages: number, siblings = 1): PageWindowItem[] {
  if (totalPages <= 0) return [];
  const slots = siblings * 2 + 5; // première, dernière, courante, voisines, deux ellipses
  if (totalPages <= slots) return Array.from({ length: totalPages }, (_, index) => index);

  const last = totalPages - 1;
  const left = Math.max(currentPage - siblings, 1);
  const right = Math.min(currentPage + siblings, last - 1);
  const items: PageWindowItem[] = [0];
  if (left > 1) items.push(left === 2 ? 1 : "ellipsis-start");
  for (let page = left; page <= right; page++) items.push(page);
  if (right < last - 1) items.push(right === last - 2 ? last - 1 : "ellipsis-end");
  items.push(last);
  return items;
}
