import type { Metadata } from "next";
import { NetworkSitesPage } from "@/views/network-sites";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sites" };

export default function Page() {
  return <NetworkSitesPage />;
}
