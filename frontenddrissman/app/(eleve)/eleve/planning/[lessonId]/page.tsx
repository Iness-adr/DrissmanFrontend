import type { Metadata } from "next";
import { LessonDetailPage } from "@/views/lesson-detail";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Séance" };

export default async function Page({ params }: { params: Promise<{ lessonId: string }> }) {
  return <LessonDetailPage lessonId={(await params).lessonId} />;
}
