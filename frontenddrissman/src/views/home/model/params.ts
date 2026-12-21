/** Filtres de l'accueil, dans l'adresse. Sans `filtres`, on applique l'état de départ de la maquette. */
export type HomeSearch = {
  tab: "ecoles" | "offres";
  view: "grille" | "liste";
  city: string;
  district: string;
  minRating: string;
  verified: boolean;
  installments: boolean;
  page: number;
};

export const RATING_CHOICES = [
  { value: "0", label: "Toutes les notes" },
  { value: "3", label: "3 et plus" },
  { value: "4", label: "4 et plus" },
  { value: "4.5", label: "4.5 et plus" }
];

export type HomeParams = Partial<Record<"onglet" | "vue" | "ville" | "quartier" | "note" | "verifie" | "echelonne" | "filtres" | "page", string | string[]>>;

export function parseHome(params: HomeParams): HomeSearch {
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const filtered = one(params.filtres) === "1";
  const rating = one(params.note);
  return {
    tab: one(params.onglet) === "offres" ? "offres" : "ecoles",
    view: one(params.vue) === "liste" ? "liste" : "grille",
    city: one(params.ville),
    district: one(params.quartier),
    minRating: RATING_CHOICES.some(choice => choice.value === rating) ? rating : "4",
    // Une case décochée n'est pas envoyée par le formulaire : absente après « Appliquer », elle vaut non.
    verified: filtered ? one(params.verifie) === "1" : true,
    installments: one(params.echelonne) === "1",
    page: Math.max(0, (Number.parseInt(one(params.page), 10) || 1) - 1)
  };
}

export function homeHref(search: HomeSearch): string {
  const query = new URLSearchParams();
  if (search.tab === "offres") query.set("onglet", "offres");
  if (search.view === "liste") query.set("vue", "liste");
  const defaults = !search.city && !search.district && search.minRating === "4" && search.verified && !search.installments;
  if (!defaults) {
    query.set("filtres", "1");
    if (search.city) query.set("ville", search.city);
    if (search.district) query.set("quartier", search.district);
    query.set("note", search.minRating);
    if (search.verified) query.set("verifie", "1");
    if (search.installments) query.set("echelonne", "1");
  }
  if (search.page > 0) query.set("page", String(search.page + 1));
  return query.size > 0 ? `/?${query}` : "/";
}

/** Numéros affichés, de 1 à `total`, avec `null` pour « … » : « 1 2 3 … 5 ». */
export function pageNumbers(current: number, total: number): (number | null)[] {
  const wanted = current <= 2 ? [1, 2, 3, total] : current >= total - 1 ? [1, total - 2, total - 1, total] : [1, current - 1, current, current + 1, total];
  const pages = [...new Set(wanted)].filter(page => page >= 1 && page <= total).sort((a, b) => a - b);
  return pages.flatMap((page, index) => (index > 0 && page - (pages[index - 1] ?? 0) > 1 ? [null, page] : [page]));
}
