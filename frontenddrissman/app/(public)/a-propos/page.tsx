import type { Metadata } from "next";
import { AboutPage } from "@/views/about";

const title = "À propos de Drissman";
const description = "Drissman réunit les auto-écoles du Cameroun, leurs offres et le suivi de la formation au permis, pour les élèves comme pour les établissements.";

export const metadata: Metadata = { title, description, alternates: { canonical: "/a-propos" }, openGraph: { title, description, url: "/a-propos", siteName: "Drissman", locale: "fr_CM", type: "website" } };

export default function Page() {
  return <AboutPage />;
}
