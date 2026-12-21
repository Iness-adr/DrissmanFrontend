import { NextResponse, type NextRequest } from "next/server";
import { serverEnvSchema, SESSION_COOKIE } from "@/shared/config";
import { COOKIE_OPTIONS } from "./cookies";
import { createRateLimiter } from "./rateLimit";
import { isSameOrigin } from "./request";

/** En-têtes du navigateur relayés. Tout le reste (tenant, Authorization, Cookie…) est abandonné. */
const REQUEST_HEADERS = ["accept", "accept-language", "content-type", "idempotency-key", "if-match"];
/** En-têtes du backend renvoyés au navigateur. */
const RESPONSE_HEADERS = ["content-type", "content-disposition", "etag", "retry-after"];
/** Ni « ; » (paramètres de matrice Spring) ni « % » (double encodage) ni « \ ». */
const SAFE_SEGMENT = /^[A-Za-z0-9._~-]+$/;
const SAFE_METHODS = ["GET", "HEAD"];
const TIMEOUT_MS = 30_000;
/** Taille maximale d'un corps relayé (pièces comprises). Le contrat n'en fixe aucune : à confirmer. */
export const MAX_BODY_BYTES = 10 * 1024 * 1024;
/** Écritures sans compte (message de contact) : par adresse, puis toutes adresses confondues. */
const perClient = createRateLimiter(5, 60_000);
const everyone = createRateLimiter(60, 60_000);

function problem(status: number, code: string, title: string): NextResponse {
  return NextResponse.json({ title, status, code }, { status, headers: { "Content-Type": "application/problem+json", "Cache-Control": "no-store" } });
}

export function isAllowedPath(segments: string[]): boolean {
  return (
    segments[0] === "api" &&
    segments[1] === "v1" &&
    segments.length > 2 &&
    segments.every(segment => SAFE_SEGMENT.test(segment) && segment !== "." && segment !== "..") &&
    segments[2]?.toLowerCase() !== "integrations"
  );
}

/** Relais vers le backend Drissman : le jeton passe du cookie à l'en-tête, jamais par le navigateur. */
export async function proxyBffRequest(request: NextRequest, segments: string[]): Promise<NextResponse> {
  if (!isAllowedPath(segments)) return problem(404, "PATH_NOT_ALLOWED", "Chemin non relayé");
  if (!SAFE_METHODS.includes(request.method) && !isSameOrigin(request)) {
    return problem(403, "CROSS_ORIGIN", "Origine refusée");
  }
  if (!SAFE_METHODS.includes(request.method) && segments[2] === "public") {
    // La dernière adresse est ajoutée par notre serveur frontal ; les précédentes viennent du client.
    const client = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "inconnu";
    if (!perClient(client) || !everyone("public")) return problem(429, "TOO_MANY_REQUESTS", "Trop de demandes, réessayez dans une minute");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return problem(413, "BODY_TOO_LARGE", "Fichier trop volumineux");
  }
  const backend = serverEnvSchema.shape.DRISSMAN_API_URL.safeParse(process.env.DRISSMAN_API_URL);
  if (!backend.success) return problem(502, "BACKEND_NOT_CONFIGURED", "Backend non configuré");

  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let upstream: Response;
  try {
    const body = SAFE_METHODS.includes(request.method) ? undefined : await request.arrayBuffer();
    // Le contrôle de l'en-tête ne suffit pas : Content-Length peut manquer ou mentir.
    if (body && body.byteLength > MAX_BODY_BYTES) return problem(413, "BODY_TOO_LARGE", "Fichier trop volumineux");
    upstream = await fetch(`${backend.data}/${segments.join("/")}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)])
    });
  } catch {
    return problem(502, "BACKEND_UNREACHABLE", "Backend injoignable");
  }
  // Une redirection du backend n'est ni suivie ni relayée.
  if (upstream.status >= 300 && upstream.status < 400 && upstream.status !== 304) {
    return problem(502, "BACKEND_REDIRECT", "Réponse inattendue du backend");
  }

  const responseHeaders = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  // Un fichier déposé par un utilisateur (HTML, SVG) ne doit pas s'exécuter sur notre origine.
  if (!responseHeaders.get("content-type")?.startsWith("application/pdf")) {
    responseHeaders.set("Content-Security-Policy", "default-src 'none'; sandbox");
  }
  const response = new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
  if (upstream.status === 401 && token) response.cookies.set(SESSION_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
  return response;
}
