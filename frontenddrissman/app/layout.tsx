import type { Metadata } from "next";
import { bodyFont, headingFont } from "@/shared/theme";
import "../src/theme/drissman-theme.css";
import "../src/theme/globals.css";

export const metadata: Metadata = {
  title: "frontenddrissman",
  description: "Projet généré par Yowyob Initializr"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${headingFont.variable} ${bodyFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
