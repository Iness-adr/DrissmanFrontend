import type { Metadata } from "next";
import { parseSearch, searchHref } from "@/features/search-sites";
import { SiteSearchPage } from "@/views/site-search";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const search = parseSearch(await searchParams);
  const place = [search.district, search.city].filter(Boolean).join(", ");
  const title = place ? `Auto-écoles à ${place}` : "Rechercher une auto-école";
  const description = `Trouvez une auto-école${place ? ` à ${place}` : " au Cameroun"} sur la carte et comparez ses offres de formation au permis.`;
  return {
    title,
    description,
    openGraph: { title, description, siteName: "Drissman", locale: "fr_CM", type: "website", images: ["/images/showcase/formation-en-ville.jpg"] },
    // La position, les filtres et le tri ne créent pas de pages distinctes pour les moteurs.
    alternates: { canonical: searchHref({ ...parseSearch({}), city: search.city, district: search.district, page: search.page }) }
  };
}

export default async function Page({ searchParams }: Props) {
  return <SiteSearchPage params={await searchParams} />;
}
