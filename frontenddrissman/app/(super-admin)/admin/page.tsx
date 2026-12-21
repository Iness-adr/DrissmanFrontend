import type { Metadata } from "next";
import { AdminHomePage } from "@/views/admin-home";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administration" };

export default function Page() {
  return <AdminHomePage />;
}
