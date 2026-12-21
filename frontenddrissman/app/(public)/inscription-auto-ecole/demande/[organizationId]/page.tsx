import type { Metadata } from "next";
import { SchoolApplicationStatusPage } from "@/views/school-application-status";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Suivi de ma demande" };

export default async function Page({ params, searchParams }: { params: Promise<{ organizationId: string }>; searchParams: Promise<{ envoyee?: string }> }) {
  return <SchoolApplicationStatusPage organizationId={(await params).organizationId} sent={(await searchParams).envoyee === "1"} />;
}
