import type { Metadata } from "next";
import { HomePage } from "@/views/home";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  return <HomePage />;
}
