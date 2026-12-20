/** Paramètres de liste du contrat : `page` (dès 0), `size` (1 à 100), `sort`. */
export type SortDirection = "asc" | "desc";
export type SortState = { field: string; direction: SortDirection };
export type PageRequest = { page?: number; size?: number; sort?: SortState | null };

/** Convertit un tri en paramètre `sort` : « name » (croissant) ou « -name » (décroissant). */
export function sortToParam(sort: SortState | null | undefined): string | undefined {
  if (!sort) return undefined;
  return sort.direction === "desc" ? `-${sort.field}` : sort.field;
}

export function pageQuery({ page = 0, size = 20, sort }: PageRequest = {}): { page: number; size: number; sort?: string } {
  const param = sortToParam(sort);
  return {
    page: Math.max(0, Math.trunc(page)),
    size: Math.min(100, Math.max(1, Math.trunc(size))),
    ...(param ? { sort: param } : {})
  };
}
