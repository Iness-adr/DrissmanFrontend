import type { Metadata } from "next";
import { cleanOfferIds } from "@/features/compare-offers";
import { OfferComparisonPage } from "@/views/offer-comparison";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Comparateur d’offres",
  description: "Comparez jusqu’à trois offres de formation au permis de conduire : prix, heures, pièces et conditions.",
  alternates: { canonical: "/comparateur" },
  openGraph: { title: "Comparateur d’offres", description: "Comparez jusqu’à trois offres de formation au permis de conduire.", url: "/comparateur", siteName: "Drissman", locale: "fr_CM", type: "website" }
};

export default async function Page({ searchParams }: { searchParams: Promise<{ offre?: string | string[] }> }) {
  const { offre } = await searchParams;
  return <OfferComparisonPage offerIds={cleanOfferIds(offre === undefined || Array.isArray(offre) ? offre : [offre])} />;
}
