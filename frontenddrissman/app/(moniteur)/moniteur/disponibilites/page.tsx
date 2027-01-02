import type { Metadata } from "next";
import { InstructorAvailabilityPage } from "@/views/instructor-availability";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mes disponibilités" };

const toPage = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <InstructorAvailabilityPage page={toPage((await searchParams).page)} />;
}
