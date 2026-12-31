import type { Metadata } from "next";
import { InstructorStudentsPage } from "@/views/instructor-students";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mes élèves" };

const toPage = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return <InstructorStudentsPage page={toPage((await searchParams).page)} />;
}
