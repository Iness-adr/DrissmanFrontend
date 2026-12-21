import type { Metadata } from "next";
import { InstructorPage } from "@/views/manager-staff";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Disponibilités" };

export default async function Page({ params }: { params: Promise<{ instructorId: string }> }) {
  return <InstructorPage instructorId={(await params).instructorId} />;
}
