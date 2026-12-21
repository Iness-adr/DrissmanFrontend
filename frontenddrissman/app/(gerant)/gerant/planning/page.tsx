import type { Metadata } from "next";
import { PlanningPage, type PlanningParams } from "@/views/manager-planning";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Planning" };

const toPage = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export default async function Page({ searchParams }: { searchParams: Promise<PlanningParams & { page?: string }> }) {
  const { page, ...params } = await searchParams;
  return <PlanningPage params={params} page={toPage(page)} />;
}
