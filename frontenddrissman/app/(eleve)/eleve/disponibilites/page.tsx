import type { Metadata } from "next";
import { MyAvailabilityPage } from "@/views/my-availability";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mes disponibilités" };

export default function Page() {
  return <MyAvailabilityPage />;
}
