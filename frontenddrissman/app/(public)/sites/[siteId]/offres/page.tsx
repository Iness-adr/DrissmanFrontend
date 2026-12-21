import type { Metadata } from "next";
import { getSiteOr404 } from "@/entities/site";
import { SiteOffersPage } from "@/views/site-offers";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ siteId: string }>; searchParams: Promise<{ permis?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await getSiteOr404((await params).siteId);
  return {
    title: `Offres de conduite – ${site.name}`,
    description: `Offres de formation au permis de ${site.name} à ${site.address.city} : prix, heures et conditions.`,
    alternates: { canonical: `/sites/${site.id}/offres` }
  };
}

export default async function Page({ params, searchParams }: Props) {
  return <SiteOffersPage siteId={(await params).siteId} category={(await searchParams).permis} />;
}
