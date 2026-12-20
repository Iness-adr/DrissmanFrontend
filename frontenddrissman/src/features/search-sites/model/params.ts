import { z } from "zod";

/** Recherche telle qu'écrite dans l'adresse (partageable). `page` commence à 0 ici, à 1 dans l'URL. */
export type SiteSearch = {
  city?: string;
  district?: string;
  category?: "A" | "B" | "C" | "D";
  position?: { latitude: number; longitude: number; radiusKm: number };
  view: "grille" | "liste";
  page: number;
};

export const RADIUS_CHOICES = [2, 5, 10, 20] as const;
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
  return {
    city: read(text, "ville"),
    district: read(text, "quartier"),
    category: read(category, "permis"),
    position: latitude !== undefined && longitude !== undefined ? { latitude, longitude, radiusKm } : undefined,
    view: raw.vue === "liste" ? "liste" : "grille",
    page: page - 1
  };
}

export function searchHref({ city, district, category: licence, position, view, page }: SiteSearch): string {
  const params = new URLSearchParams();
  if (city) params.set("ville", city);
  if (district) params.set("quartier", district);
  if (licence) params.set("permis", licence);
  if (position) {
    params.set("lat", String(position.latitude));
    params.set("lng", String(position.longitude));
    params.set("rayon", String(position.radiusKm));
  }
  if (view === "liste") params.set("vue", view);
  if (page > 0) params.set("page", String(page + 1));
  const query = params.toString();
  return query ? `/sites?${query}` : "/sites";
}

/** Paramètres de `searchSites`. */
export function toSiteQuery({ city, district, category: licenceCategory, position, page }: SiteSearch) {
  return {
    ...(city ? { city } : {}),
    ...(district ? { district } : {}),
    ...(licenceCategory ? { licenceCategory } : {}),
    ...(position
      ? { latitude: position.latitude, longitude: position.longitude, radiusMeters: position.radiusKm * 1000 }
      : {}),
    page,
    size: PAGE_SIZE
  };
}
