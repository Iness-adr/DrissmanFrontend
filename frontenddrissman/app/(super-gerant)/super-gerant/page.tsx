import type { Metadata } from "next";
import { NetworkHomePage } from "@/views/network-home";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Espace super-gérant" };

export default function Page() {
  return <NetworkHomePage />;
}
