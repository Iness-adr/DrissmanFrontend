import type { Metadata } from "next";
import { SubscriptionPage } from "@/views/subscription";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Souscrire", robots: { index: false, follow: false } };

type Props = { params: Promise<{ offerId: string }>; searchParams: Promise<{ devis?: string }> };

export default async function Page({ params, searchParams }: Props) {
  return <SubscriptionPage offerId={(await params).offerId} quoteId={(await searchParams).devis} />;
}
