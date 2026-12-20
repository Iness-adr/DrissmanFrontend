import type { Metadata } from "next";
import { getSiteUrl } from "@/shared/config";
import { bodyFont, headingFont } from "@/shared/theme";
import "../src/theme/drissman-theme.css";
import "../src/theme/globals.css";

export function generateMetadata(): Metadata {
  const baseUrl = getSiteUrl();
  return {
    ...(baseUrl ? { metadataBase: new URL(baseUrl) } : {}),
    title: { default: "Drissman – Trouvez votre auto-école au Cameroun", template: "%s | Drissman" },
    description: "Comparez les auto-écoles du Cameroun et leurs offres de formation au permis de conduire."
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${headingFont.variable} ${bodyFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
