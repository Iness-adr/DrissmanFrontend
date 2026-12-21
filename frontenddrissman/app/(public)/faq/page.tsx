import type { Metadata } from "next";
import { FaqPage } from "@/views/faq";

export const metadata: Metadata = { title: "Questions fréquentes", description: "Inscription, paiement et séances sur DRISSMAN." };

export default function Page() {
  return <FaqPage />;
}
