import type { Metadata } from "next";
import { ContactPage } from "@/views/contact";

export const metadata: Metadata = { title: "Contact", description: "Coordonnées de DRISSMAN." };

export default function Page() {
  return <ContactPage />;
}
