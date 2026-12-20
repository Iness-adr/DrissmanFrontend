import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isDevUiEnabled } from "@/shared/config";
import { DevUiGalleryPage } from "@/views/dev-ui-gallery";

// Évaluée à chaque requête : le drapeau ENABLE_DEV_UI est lu au démarrage du serveur, pas au build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Composants (développement)",
  robots: { index: false, follow: false }
};

export default function DevUiPage() {
  if (!isDevUiEnabled()) notFound();
  return <DevUiGalleryPage />;
}
