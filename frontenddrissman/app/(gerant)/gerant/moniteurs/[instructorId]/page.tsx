import type { Metadata } from "next";
import { InstructorPage } from "@/views/manager-staff";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Disponibilités" };

export default async function Page({ params, searchParams }: { params: Promise<{ instructorId: string }>; searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(0, Number.parseInt((await searchParams).page ?? "0", 10) || 0);
  return <InstructorPage instructorId={(await params).instructorId} page={page} />;
}
