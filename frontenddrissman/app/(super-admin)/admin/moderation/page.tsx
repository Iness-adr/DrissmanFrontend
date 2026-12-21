import type { Metadata } from "next";
import { AdminModerationPage } from "@/views/admin-moderation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Modération" };

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <AdminModerationPage page={Math.max(0, Number((await searchParams).page) || 0)} />;
}
