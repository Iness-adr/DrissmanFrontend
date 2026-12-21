import type { Metadata } from "next";
import { AdminOrganizationsPage } from "@/views/admin-organizations";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Auto-écoles" };

export default async function Page({ searchParams }: { searchParams: Promise<{ etat?: string; page?: string }> }) {
  const { etat, page } = await searchParams;
  return <AdminOrganizationsPage status={etat} page={Math.max(0, Number(page) || 0)} />;
}
