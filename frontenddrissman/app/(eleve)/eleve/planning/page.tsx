import type { Metadata } from "next";
import { MyPlanningPage } from "@/views/my-planning";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon planning" };

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(0, Number.parseInt((await searchParams).page ?? "0", 10) || 0);
  return <MyPlanningPage page={page} />;
}
