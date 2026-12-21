import type { Metadata } from "next";
import { SecretaryHomePage } from "@/views/secretary-home";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Secrétariat" };

export default function Page() {
  return <SecretaryHomePage />;
}
