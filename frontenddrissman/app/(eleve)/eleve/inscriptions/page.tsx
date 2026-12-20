import type { Metadata } from "next";
import { MyEnrollmentsPage } from "@/views/my-enrollments";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mes inscriptions" };

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(0, Number.parseInt((await searchParams).page ?? "0", 10) || 0);
  return <MyEnrollmentsPage page={page} />;
}
