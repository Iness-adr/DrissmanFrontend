import type { Metadata } from "next";
import { InstructorHomePage } from "@/views/instructor-home";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Espace moniteur" };

export default function Page() {
  return <InstructorHomePage />;
}
