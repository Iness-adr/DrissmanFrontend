import type { Metadata } from "next";
import { FleetPage } from "@/views/manager-fleet";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Véhicules" };

const toPage = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <FleetPage page={toPage((await searchParams).page)} />;
}
