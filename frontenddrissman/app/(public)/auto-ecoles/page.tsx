import type { Metadata } from "next";
import { SchoolDirectoryPage, type DirectoryParams } from "@/views/school-directory";

export const dynamic = "force-dynamic";
const title = "Les auto-écoles du Cameroun";
const description = "Parcourez les auto-écoles du Cameroun, filtrez par ville et par permis, puis découvrez leur présentation et leurs offres de formation.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/auto-ecoles" },
  openGraph: { title, description, url: "/auto-ecoles", siteName: "Drissman", locale: "fr_CM", type: "website", images: ["/images/showcase/formation-en-ville.jpg"] }
};

export default async function Page({ searchParams }: { searchParams: Promise<DirectoryParams> }) {
  return <SchoolDirectoryPage params={await searchParams} />;
}
