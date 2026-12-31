import type { Metadata } from "next";
import { NetworkSitePage } from "@/views/network-sites";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Site" };

export default async function Page({ params }: { params: Promise<{ siteId: string }> }) {
  return <NetworkSitePage siteId={(await params).siteId} />;
}
