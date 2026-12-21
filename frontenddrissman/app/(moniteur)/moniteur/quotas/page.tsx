import type { Metadata } from "next";
import { InstructorStudentsPage } from "@/views/instructor-students";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Quotas des élèves" };

export default function Page() {
  return <InstructorStudentsPage />;
}
