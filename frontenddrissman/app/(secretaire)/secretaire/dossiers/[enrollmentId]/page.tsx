import type { Metadata } from "next";
import { DossierReviewPage } from "@/views/dossier-review";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dossier" };

export default async function Page({ params }: { params: Promise<{ enrollmentId: string }> }) {
  return <DossierReviewPage enrollmentId={(await params).enrollmentId} />;
}
