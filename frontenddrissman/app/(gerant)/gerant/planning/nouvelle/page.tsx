import type { Metadata } from "next";
import { NewLessonPage, type NewLessonParams } from "@/views/manager-planning";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Planifier une séance" };

export default async function Page({ searchParams }: { searchParams: Promise<NewLessonParams> }) {
  return <NewLessonPage params={await searchParams} />;
}
