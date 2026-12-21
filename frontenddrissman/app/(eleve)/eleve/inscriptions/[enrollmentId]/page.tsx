import type { Metadata } from "next";
import { EnrollmentTrackingPage } from "@/views/enrollment-tracking";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon inscription" };

type Props = { params: Promise<{ enrollmentId: string }>; searchParams: Promise<{ paiement?: string; soumis?: string }> };

export default async function Page({ params, searchParams }: Props) {
  const query = await searchParams;
  return <EnrollmentTrackingPage enrollmentId={(await params).enrollmentId} returnedFromPayment={query.paiement === "retour"} justSubmitted={query.soumis === "1"} />;
}
