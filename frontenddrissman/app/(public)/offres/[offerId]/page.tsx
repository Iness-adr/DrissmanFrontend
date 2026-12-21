import type { Metadata } from "next";
import { getOfferOr404 } from "@/entities/offer";
import { formatMoney } from "@/shared/lib";
import { OfferDetailPage } from "@/views/offer-detail";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ offerId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const offer = await getOfferOr404((await params).offerId);
  const title = `${offer.name} – ${formatMoney(offer.totalPrice.amount)}`;
  const description = `${offer.name}, permis ${offer.licenceCategory} : ${formatMoney(offer.totalPrice.amount)}. Prestations, pièces à prévoir et conditions.`;
  return {
    title,
    description,
    alternates: { canonical: `/offres/${offer.id}` },
    openGraph: { title, description, url: `/offres/${offer.id}`, siteName: "Drissman", locale: "fr_CM", type: "website", images: offer.photoUrl?.startsWith("/") ? [offer.photoUrl] : [] }
  };
}

export default async function Page({ params }: Props) {
  return <OfferDetailPage offerId={(await params).offerId} />;
}
