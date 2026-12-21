import type { Metadata } from "next";
import { OfferDetailPage } from "@/views/manager-offers";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Offre" };

export default async function Page({ params }: { params: Promise<{ offerId: string }> }) {
  return <OfferDetailPage offerId={(await params).offerId} />;
}
