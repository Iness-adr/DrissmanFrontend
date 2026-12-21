import type { Metadata } from "next";
import { OfferListPage } from "@/views/manager-offers";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Offres" };

const toPage = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const { status, page } = await searchParams;
  return <OfferListPage status={status} page={toPage(page)} />;
}
