import { z } from "zod";

/** Recherche telle qu'écrite dans l'adresse (partageable). `page` commence à 0 ici, à 1 dans l'URL. */
export type SiteSearch = {
  city?: string;
  district?: string;
  categories: ("A" | "B" | "C" | "D")[];
  maxPrice?: number;
  minRating?: number;
  examFeeIncluded: boolean;
  installments: boolean;
  openNow: boolean;
  verified: boolean;
  sort: SortChoice;
  position?: { latitude: number; longitude: number; radiusKm: number };
  page: number;
};

export type SortChoice = "relevance" | "distance" | "rating" | "price";
export const SORT_CHOICES: { value: SortChoice; label: string }[] = [
  { value: "relevance", label: "Trier par : Pertinence" },
  { value: "rating", label: "Trier par : Meilleure note" },
  { value: "price", label: "Trier par : Prix croissant" },
  { value: "distance", label: "Trier par : Distance" }
];

export const MAX_RADIUS_KM = 15;
export const MAX_PRICE = 500_000;
export const PAGE_SIZE = 12;

type RawParams = Record<string, string | string[] | undefined>;

const text = z.string().trim().min(1).max(80);
const category = z.enum(["A", "B", "C", "D"]);
const coordinate = (limit: number) => z.coerce.number().min(-limit).max(limit);

/** Une valeur absente, répétée ou invalide est ignorée, jamais signalée en erreur. */
export function parseSearch(raw: RawParams): SiteSearch {
  const read = <T>(schema: z.ZodType<T>, key: string): T | undefined => {
    const value = raw[key];
    if (typeof value !== "string" || value.trim() === "") return undefined;
    const result = schema.safeParse(value);
    return result.success ? result.data : undefined;
  };
  const latitude = read(coordinate(90), "lat");
  const longitude = read(coordinate(180), "lng");
  const radiusKm = read(z.coerce.number().int().min(1).max(100), "rayon") ?? 5;
  const page = read(z.coerce.number().int().min(1).max(10_000), "page") ?? 1;
  const price = read(z.coerce.number().int().min(0), "prix");
  const rating = read(z.coerce.number().min(1).max(5), "note");
  const categories = [raw.permis ?? []].flat().flatMap(value => {
    const result = category.safeParse(value);
    return result.success ? [result.data] : [];
  });
  return {
    city: read(text, "ville"),
    district: read(text, "quartier"),
    categories: [...new Set(categories)].sort(),
    maxPrice: price !== undefined && price < MAX_PRICE ? price : undefined,
    minRating: rating,
    examFeeIncluded: raw.examen === "1",
    installments: raw.echelonne === "1",
    openNow: raw.ouvert === "1",
    verified: raw.verifie === "1",
    sort: read(z.enum(["relevance", "distance", "rating", "price"]), "tri") ?? "relevance",
    position: latitude !== undefined && longitude !== undefined ? { latitude, longitude, radiusKm } : undefined,
    page: page - 1
  };
}

export function searchHref(search: SiteSearch): string {
  const { city, district, categories, maxPrice, minRating, position, sort, page } = search;
  const params = new URLSearchParams();
  if (city) params.set("ville", city);
  if (district) params.set("quartier", district);
  for (const code of categories) params.append("permis", code);
  if (maxPrice !== undefined) params.set("prix", String(maxPrice));
  if (minRating !== undefined) params.set("note", String(minRating));
  if (search.examFeeIncluded) params.set("examen", "1");
  if (search.installments) params.set("echelonne", "1");
  if (search.openNow) params.set("ouvert", "1");
  if (search.verified) params.set("verifie", "1");
  if (position) {
    params.set("lat", String(position.latitude));
    params.set("lng", String(position.longitude));
    params.set("rayon", String(position.radiusKm));
  }
  if (sort !== "relevance") params.set("tri", sort);
  if (page > 0) params.set("page", String(page + 1));
  const query = params.toString();
  return query ? `/sites?${query}` : "/sites";
}

/** Paramètres de `searchSites`. Les filtres autres que ville, quartier et position sont « maquette-only ». */
export function toSiteQuery(search: SiteSearch) {
  const { city, district, categories, maxPrice, minRating, position, sort, page } = search;
  return {
    ...(city ? { city } : {}),
    ...(district ? { district } : {}),
    // maquette-only : absent du contrat officiel
    ...(categories.length > 0 ? { licenceCategories: categories } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(minRating !== undefined ? { minRating } : {}),
    ...(search.examFeeIncluded ? { examFeeIncluded: true } : {}),
    ...(search.installments ? { installments: true } : {}),
    ...(search.openNow ? { openNow: true } : {}),
    ...(search.verified ? { verified: true } : {}),
    ...(position
      ? { latitude: position.latitude, longitude: position.longitude, radiusMeters: position.radiusKm * 1000 }
      : {}),
    sort,
    page,
    size: PAGE_SIZE
  };
}
