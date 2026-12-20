import localFont from "next/font/local";

// Polices variables (axe de graisse), sous-ensemble « latin » : couvre le français (accents, œ).
// Les fichiers viennent des paquets @fontsource-variable (voir fonts/README.md).
// next/font les sert depuis le site : aucune requête vers un tiers, aucun chargement bloquant.

/** Titres (h1 à h4, chiffres clés). Définit la variable CSS `--font-face-heading` sur <html>. */
export const headingFont = localFont({
  src: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--font-face-heading"
});

/** Texte courant et formulaires. Définit la variable CSS `--font-face-body` sur <html>. */
export const bodyFont = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-face-body"
});
