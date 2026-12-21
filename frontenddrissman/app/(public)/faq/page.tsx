import type { Metadata } from "next";
import { FaqPage } from "@/views/faq";

export const metadata: Metadata = { title: "Questions fréquentes", description: "Inscription, paiement et séances sur DRISSMAN." };

export default async function Page({ searchParams }: { searchParams: Promise<{ theme?: string }> }) {
  return <FaqPage theme={(await searchParams).theme} />;
}
