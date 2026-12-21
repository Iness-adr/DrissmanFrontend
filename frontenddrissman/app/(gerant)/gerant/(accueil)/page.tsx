import type { Metadata } from "next";
import { ManagerHomePage } from "@/views/manager-home";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gestion du site" };

export default function Page() {
  return <ManagerHomePage />;
}
