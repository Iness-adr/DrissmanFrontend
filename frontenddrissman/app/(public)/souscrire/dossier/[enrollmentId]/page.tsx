import type { Metadata } from "next";
import { parseStep, TunnelDossierPage } from "@/views/subscription";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Souscrire", robots: { index: false, follow: false } };

type Props = { params: Promise<{ enrollmentId: string }>; searchParams: Promise<{ etape?: string }> };

export default async function Page({ params, searchParams }: Props) {
  return <TunnelDossierPage enrollmentId={(await params).enrollmentId} step={parseStep((await searchParams).etape)} />;
}
