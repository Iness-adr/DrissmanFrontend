import type { Metadata } from "next";
import { EnrollmentTrackingPage } from "@/views/enrollment-tracking";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon inscription" };

type Props = { params: Promise<{ enrollmentId: string }>; searchParams: Promise<{ paiement?: string }> };

export default async function Page({ params, searchParams }: Props) {
  return <EnrollmentTrackingPage enrollmentId={(await params).enrollmentId} returnedFromPayment={(await searchParams).paiement === "retour"} />;
}
