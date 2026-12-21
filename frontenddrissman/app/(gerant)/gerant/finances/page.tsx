import type { Metadata } from "next";
import { FinancesPage } from "@/views/manager-finances";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Finances" };

type Props = { searchParams: Promise<{ page?: string; retard?: string }> };

export default async function Page({ searchParams }: Props) {
  const params = await searchParams;
  return <FinancesPage page={Math.max(0, Number.parseInt(params.page ?? "0", 10) || 0)} overdueOnly={params.retard === "1"} />;
}
