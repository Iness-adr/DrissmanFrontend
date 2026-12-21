import type { Metadata } from "next";
import { AdminCommissionsPage } from "@/views/admin-commissions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Commissions" };

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <AdminCommissionsPage page={Math.max(0, Number((await searchParams).page) || 0)} />;
}
