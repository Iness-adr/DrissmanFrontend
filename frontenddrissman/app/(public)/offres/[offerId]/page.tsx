import type { Metadata } from "next";
import { getOfferOr404 } from "@/entities/offer";
import { formatMoney } from "@/shared/lib";
import { OfferDetailPage } from "@/views/offer-detail";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ offerId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const offer = await getOfferOr404((await params).offerId);
  return {
    title: offer.name,
    description: `${offer.name}, permis ${offer.licenceCategory} : ${formatMoney(offer.totalPrice.amount)}. Prestations, pièces à prévoir et conditions.`,
    alternates: { canonical: `/offres/${offer.id}` }
  };
}

export default async function Page({ params }: Props) {
  return <OfferDetailPage offerId={(await params).offerId} />;
}
