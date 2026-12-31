import type { Metadata } from "next";
import { AdminDocumentsPage } from "@/views/admin-documents";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pièces exigées" };

export default function Page() {
  return <AdminDocumentsPage />;
}
