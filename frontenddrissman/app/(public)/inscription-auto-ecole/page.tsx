import type { Metadata } from "next";
import { SchoolPlansPage } from "@/views/school-plans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Inscrire mon auto-école" };

export default function Page() {
  return <SchoolPlansPage />;
}
