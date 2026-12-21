import type { Metadata } from "next";
import { LessonAdminPage } from "@/views/manager-planning";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Séance" };

export default async function Page({ params }: { params: Promise<{ lessonId: string }> }) {
  return <LessonAdminPage lessonId={(await params).lessonId} />;
}
