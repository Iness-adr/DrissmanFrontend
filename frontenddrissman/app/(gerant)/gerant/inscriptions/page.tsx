import type { Metadata } from "next";
import { ManagerEnrollmentsPage } from "@/views/manager-enrollments";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Inscriptions" };

const toPage = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export default async function Page({ searchParams }: { searchParams: Promise<{ vue?: string; page?: string }> }) {
  const { vue, page } = await searchParams;
  return <ManagerEnrollmentsPage view={vue} page={toPage(page)} />;
}
