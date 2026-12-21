import type { Metadata } from "next";
import { AdminRolesPage } from "@/views/admin-roles";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Utilisateurs" };

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <AdminRolesPage page={Math.max(0, Number((await searchParams).page) || 0)} />;
}
