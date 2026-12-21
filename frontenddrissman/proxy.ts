import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/shared/config";

/** Sans session, renvoie vers la connexion. Rien d'autre : les droits sont contrôlés par le backend. */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = new URLSearchParams({ next: request.nextUrl.pathname }).toString();
  return NextResponse.redirect(login);
}

// Liste écrite en toutes lettres (exigé par Next) ; un test vérifie qu'elle couvre chaque espace.
export const config = {
  matcher: ["/eleve/:path*", "/moniteur/:path*", "/secretaire/:path*", "/gerant/:path*", "/super-gerant/:path*", "/admin/:path*", "/espace/:path*", "/souscrire/:path*", "/profil/:path*", "/notifications/:path*", "/inscription-auto-ecole/forfait/:path*", "/inscription-auto-ecole/demande/:path*"]
};
