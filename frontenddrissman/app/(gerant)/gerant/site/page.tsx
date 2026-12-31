import type { Metadata } from "next";
import { ManagerSitePage } from "@/views/manager-site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fiche du site" };

export default function Page() {
  return <ManagerSitePage />;
}
