import type { Metadata } from "next";
import { getSiteOr404 } from "@/entities/site";
import { SiteDetailPage } from "@/views/site-detail";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ siteId: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await getSiteOr404((await params).siteId);
  return {
    title: `${site.name} – ${site.address.city}`,
    description: `${site.name} à ${[site.address.district, site.address.city].filter(Boolean).join(", ")} : offres de formation au permis ${site.licenceCategories.join(", ")}, horaires et contact.`,
    alternates: { canonical: `/sites/${site.id}` }
  };
}

export default async function Page({ params, searchParams }: Props) {
  const page = Number((await searchParams).page ?? 1);
  return <SiteDetailPage siteId={(await params).siteId} page={Number.isInteger(page) && page > 0 ? page - 1 : 0} />;
}
