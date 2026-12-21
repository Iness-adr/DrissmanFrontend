import type { Metadata } from "next";
import { StaffPage } from "@/views/manager-staff";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Personnel" };

const toPage = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <StaffPage page={toPage((await searchParams).page)} />;
}
