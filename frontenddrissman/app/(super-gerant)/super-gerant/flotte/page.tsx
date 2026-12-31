import type { Metadata } from "next";
import { NetworkFleetPage } from "@/views/network-fleet";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Flotte de véhicules" };

const toPage = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export default async function Page({ searchParams }: { searchParams: Promise<{ site?: string; page?: string }> }) {
  const { site, page } = await searchParams;
  return <NetworkFleetPage siteId={site} page={toPage(page)} />;
}
