import type { MetadataRoute } from "next";
import { getSiteUrl, SPACES } from "@/shared/config";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dev/", "/espace", "/profil", "/notifications", ...Object.values(SPACES).map(space => space.path)] },
    ...(baseUrl ? { sitemap: `${baseUrl}/sitemap.xml` } : {})
  };
}
