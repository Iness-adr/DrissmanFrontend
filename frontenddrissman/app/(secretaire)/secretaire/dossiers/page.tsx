import type { Metadata } from "next";
import { parseFilters, SiteDossiersPage } from "@/views/site-dossiers";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dossiers d’inscription" };

type Props = { searchParams: Promise<{ status?: string; fileStatus?: string; q?: string; tri?: string; page?: string }> };

export default async function Page({ searchParams }: Props) {
  const params = await searchParams;
  return <SiteDossiersPage filters={parseFilters(params)} page={Math.max(0, Number.parseInt(params.page ?? "0", 10) || 0)} />;
}
