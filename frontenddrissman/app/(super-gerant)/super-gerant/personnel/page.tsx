import type { Metadata } from "next";
import { NetworkStaffPage } from "@/views/network-staff";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Personnel" };

export default async function Page({ searchParams }: { searchParams: Promise<{ site?: string }> }) {
  return <NetworkStaffPage siteId={(await searchParams).site} />;
}
