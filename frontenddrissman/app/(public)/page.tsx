import type { Metadata } from "next";
import { HomePage, type HomeParams } from "@/views/home";

export const dynamic = "force-dynamic";
const title = "Auto-écoles au Cameroun : comparez et inscrivez-vous";
const description = "Marché des auto-écoles au Cameroun : établissements vérifiés, notes des élèves, prix des formations au permis et inscription en ligne.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: "Drissman", locale: "fr_CM", type: "website", images: ["/images/showcase/hero-city.jpg"] }
};

export default async function Page({ searchParams }: { searchParams: Promise<HomeParams> }) {
  return <HomePage params={await searchParams} />;
}
