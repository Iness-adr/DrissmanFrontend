import type { MetadataRoute } from "next";
import { findSites } from "@/entities/site";
import { getSiteUrl } from "@/shared/config";

export const dynamic = "force-dynamic";

/** Pages fixes et fiches des sites (1 000 au plus). Un backend absent ne fait pas échouer le plan. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  if (!baseUrl) return [];
  const entries: MetadataRoute.Sitemap = ["/", "/auto-ecoles", "/sites", "/a-propos", "/comparateur", "/faq", "/contact", "/inscription-auto-ecole"].map(path => ({ url: `${baseUrl}${path}` }));
  try {
    for (let page = 0; page < 10; page++) {
      const { page: result } = await findSites({ page, size: 100 });
      entries.push(...result.items.flatMap(site => [{ url: `${baseUrl}/sites/${site.id}` }, { url: `${baseUrl}/sites/${site.id}/offres` }]));
      if ((page + 1) * 100 >= result.totalItems) break;
    }
  } catch {
    // Les pages fixes suffisent tant que le backend ne répond pas.
  }
  return entries;
}
