import type { Metadata } from "next";
import { CreditsPage } from "@/views/credits";

export const metadata: Metadata = { title: "Crédits des photos" };

export default function Page() {
  return <CreditsPage />;
}
