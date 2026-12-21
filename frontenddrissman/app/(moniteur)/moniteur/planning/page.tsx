import type { Metadata } from "next";
import { InstructorPlanningPage } from "@/views/instructor-planning";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon planning" };

export default async function Page({ searchParams }: { searchParams: Promise<{ jour?: string }> }) {
  return <InstructorPlanningPage selected={(await searchParams).jour} />;
}
