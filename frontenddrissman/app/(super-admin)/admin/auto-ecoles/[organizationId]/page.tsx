import type { Metadata } from "next";
import { AdminOrganizationPage } from "@/views/admin-organization";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Demande d’intégration" };

export default async function Page({ params }: { params: Promise<{ organizationId: string }> }) {
  return <AdminOrganizationPage organizationId={(await params).organizationId} />;
}
