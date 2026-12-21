import type { Metadata } from "next";
import { InstructorLessonPage } from "@/views/instructor-lesson";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Séance" };

export default async function Page({ params }: { params: Promise<{ lessonId: string }> }) {
  return <InstructorLessonPage lessonId={(await params).lessonId} />;
}
