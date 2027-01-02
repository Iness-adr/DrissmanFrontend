import type { Metadata } from "next";
import { ManagerAbsencesPage } from "@/views/manager-absences";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Absences" };

const toPage = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export default async function Page({ searchParams }: { searchParams: Promise<{ vue?: string; page?: string }> }) {
  const { vue, page } = await searchParams;
  return <ManagerAbsencesPage students={vue === "eleves"} page={toPage(page)} />;
}
