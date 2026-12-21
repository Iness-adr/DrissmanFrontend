import type { Metadata } from "next";
import { HomePage, type HomeParams } from "@/views/home";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Page({ searchParams }: { searchParams: Promise<HomeParams> }) {
  return <HomePage params={await searchParams} />;
}
