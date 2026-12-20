import type { Metadata } from "next";
import { MyPaymentsPage } from "@/views/my-payments";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Paiements" };

export default function Page() {
  return <MyPaymentsPage />;
}
