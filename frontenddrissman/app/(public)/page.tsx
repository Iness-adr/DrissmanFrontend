import type { Metadata } from "next";
import { HomePage } from "@/views/home";

export const dynamic = "force-dynamic";
const title = "Drissman : trouvez votre auto-école et passez votre permis au Cameroun";
const description = "Comparez les auto-écoles du Cameroun, choisissez une offre de formation au permis et suivez votre dossier en ligne.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: "Drissman", locale: "fr_CM", type: "website", images: ["/images/showcase/formation-en-ville.jpg"] }
};

export default function Page() {
  return <HomePage />;
}
