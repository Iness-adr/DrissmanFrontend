import type { Metadata } from "next";
import { getSiteOr404 } from "@/entities/site";
import { parseTab, SiteDetailPage } from "@/views/site-detail";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ siteId: string }>; searchParams: Promise<{ onglet?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await getSiteOr404((await params).siteId);
  const title = `${site.name} – ${site.address.city}`;
  const description = `${site.name} à ${[site.address.district, site.address.city].filter(Boolean).join(", ")} : offres de formation au permis ${site.licenceCategories.join(", ")}, horaires et contact.`;
  return {
    title,
    description,
    alternates: { canonical: `/sites/${site.id}` },
    openGraph: { title, description, url: `/sites/${site.id}`, siteName: "Drissman", locale: "fr_CM", type: "website", images: site.photos?.filter(photo => photo.startsWith("/")).slice(0, 1) ?? [] }
  };
}

export default async function Page({ params, searchParams }: Props) {
  return <SiteDetailPage siteId={(await params).siteId} tab={parseTab((await searchParams).onglet)} />;
}
