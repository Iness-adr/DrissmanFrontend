import type { Metadata } from "next";
import { SchoolApplicationPage } from "@/views/school-application";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Inscrire mon auto-école" };

export default async function Page({ params }: { params: Promise<{ planCode: string }> }) {
  return <SchoolApplicationPage planCode={(await params).planCode} />;
}
