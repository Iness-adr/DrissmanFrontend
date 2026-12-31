import type { Metadata } from "next";
import { FinancesPage, parseFinances } from "@/views/manager-finances";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Suivi des paiements" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <FinancesPage params={parseFinances(await searchParams)} />;
}
