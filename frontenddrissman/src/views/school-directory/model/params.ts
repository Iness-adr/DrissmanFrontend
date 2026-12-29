/** Filtres de la liste des auto-écoles, dans l'adresse. */
export type DirectorySearch = {
  tab: "ecoles" | "offres";
  view: "grille" | "liste";
  city: string;
  categories: ("A" | "B" | "C" | "D")[];
  page: number;
};

export const DIRECTORY_PATH = "/auto-ecoles";
const CATEGORIES = ["A", "B", "C", "D"] as const;

export type DirectoryParams = Partial<Record<"onglet" | "vue" | "ville" | "permis" | "page", string | string[]>>;

export function parseDirectory(params: DirectoryParams): DirectorySearch {
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const asked = ([] as string[]).concat(params.permis ?? []);
  return {
    tab: one(params.onglet) === "offres" ? "offres" : "ecoles",
    view: one(params.vue) === "liste" ? "liste" : "grille",
    city: one(params.ville).trim().slice(0, 80),
    categories: CATEGORIES.filter(code => asked.includes(code)),
    page: Math.max(0, (Number.parseInt(one(params.page), 10) || 1) - 1)
  };
}

export function directoryHref(search: DirectorySearch): string {
  const query = new URLSearchParams();
  if (search.tab === "offres") query.set("onglet", "offres");
  if (search.view === "liste") query.set("vue", "liste");
  if (search.city) query.set("ville", search.city);
  for (const code of search.categories) query.append("permis", code);
  if (search.page > 0) query.set("page", String(search.page + 1));
  return query.size > 0 ? `${DIRECTORY_PATH}?${query}` : DIRECTORY_PATH;
}
