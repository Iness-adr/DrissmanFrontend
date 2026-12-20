import type { Metadata } from "next";
import { StudentHomePage } from "@/views/student-home";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon espace" };

export default function Page() {
  return <StudentHomePage />;
}
