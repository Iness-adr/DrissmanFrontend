import type { Metadata } from "next";
import { ManagerEnrollmentPage } from "@/views/manager-enrollments";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Inscription" };

export default async function Page({ params }: { params: Promise<{ enrollmentId: string }> }) {
  return <ManagerEnrollmentPage enrollmentId={(await params).enrollmentId} />;
}
