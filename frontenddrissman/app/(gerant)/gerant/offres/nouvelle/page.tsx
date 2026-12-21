import type { Metadata } from "next";
import { NewOfferPage } from "@/views/manager-offers";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nouvelle offre" };

export default function Page() {
  return <NewOfferPage />;
}
