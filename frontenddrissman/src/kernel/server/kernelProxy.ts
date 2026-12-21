import { NextRequest, NextResponse } from "next/server";

/**
 * BFF Kernel : le SEUL endroit où la clé API serveur est utilisée.
 *
 * Règles de sécurité (ne pas assouplir sans revue) :
 *  1. Les en-têtes envoyés au Kernel sont construits par ALLOW-LIST. On ne recopie jamais
 *     aveuglément ceux du navigateur : sinon un client peut injecter `X-Api-Key` et se faire
 *     passer pour l'application (élévation de privilèges).
 *  2. `X-Api-Key` / `X-Client-Id` proviennent EXCLUSIVEMENT de l'environnement serveur.
 *  3. Les chemins atteignables sont restreints (`KERNEL_ALLOWED_PATH_PREFIXES`) : sans cela le
 *     navigateur peut viser n'importe quel endpoint Kernel — y compris d'administration — avec
 *     les identifiants du serveur.
 */

/**
 * En-têtes de la requête navigateur relayés. Ni jeton ni contexte (organisation, agence, tenant) :
 * le navigateur n'en détient aucun, et le relais ajoute la clé du serveur.
 */
const FORWARDABLE_REQUEST_HEADERS = ["accept", "accept-language", "content-type"];

/** Ni « .. », ni « % » (double encodage), ni « ; », ni « \\ ». */
const SAFE_SEGMENT = /^[A-Za-z0-9._~-]+$/;
const SAFE_METHODS = ["GET", "HEAD"];
const MAX_BODY_BYTES = 1024 * 1024;

/** En-têtes de réponse à ne jamais renvoyer tels quels au navigateur. */
const STRIPPED_RESPONSE_HEADERS = ["content-encoding", "content-length", "transfer-encoding", "connection", "set-cookie"];

function kernelBaseUrl(): string {
  return (process.env.KERNEL_BASE_URL ?? "https://kernel-core.yowyob.com").replace(/\/$/, "");
}

function allowedPathPrefixes(): string[] {
  return (process.env.KERNEL_ALLOWED_PATH_PREFIXES ?? "")
    .split(",")
    .map(prefix => prefix.trim().replace(/^\//, ""))
    .filter(Boolean);
}

/** Même règle que le relais Drissman (cette couche ne peut pas importer `shared`). */
function isSameOrigin(request: NextRequest): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
}

/** Fermé par défaut : sans périmètre déclaré, rien n'est relayé. */
function isPathAllowed(path: string[]): boolean {
  if (!path.every(segment => SAFE_SEGMENT.test(segment) && segment !== "." && segment !== "..")) return false;
  const suffix = path.join("/");
  const prefixes = allowedPathPrefixes();
  return prefixes.some(prefix => suffix === prefix.replace(/\/$/, "") || suffix.startsWith(prefix));
}

function buildHeaders(request: NextRequest): Headers {
  const headers = new Headers();
  for (const name of FORWARDABLE_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  // Identité de l'application : serveur uniquement, jamais influençable par le navigateur.
  const clientId = process.env.KERNEL_CLIENT_ID;
  const apiKey = process.env.KERNEL_API_KEY;
  if (clientId) headers.set("X-Client-Id", clientId);
  if (apiKey) headers.set("X-Api-Key", apiKey);

  // Le tenant vient de la configuration du serveur, jamais d'un en-tête du client.
  const tenantId = process.env.KERNEL_TENANT_ID;
  if (tenantId) headers.set("X-Tenant-Id", tenantId);

  return headers;
}

export async function proxyKernelRequest(request: NextRequest, path: string[]): Promise<NextResponse> {
  const suffix = path.join("/");
  const refuse = (status: number, errorCode: string, message: string) => NextResponse.json({ success: false, message, errorCode }, { status });
  if (!isPathAllowed(path)) return refuse(403, "PATH_NOT_ALLOWED", "Chemin Kernel non autorisé par le BFF.");
  if (!SAFE_METHODS.includes(request.method) && !isSameOrigin(request)) return refuse(403, "CROSS_ORIGIN", "Origine refusée.");

  const target = `${kernelBaseUrl()}/${suffix}${request.nextUrl.search}`;
  const body = SAFE_METHODS.includes(request.method) ? undefined : await request.arrayBuffer();
  if (body && body.byteLength > MAX_BODY_BYTES) return refuse(413, "BODY_TOO_LARGE", "Corps trop volumineux.");

  const response = await fetch(target, {
    method: request.method,
    headers: buildHeaders(request),
    body,
    cache: "no-store",
    redirect: "manual"
  });

  const responseHeaders = new Headers(response.headers);
  for (const name of STRIPPED_RESPONSE_HEADERS) responseHeaders.delete(name);

  responseHeaders.set("Cache-Control", "no-store");
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  responseHeaders.set("Content-Security-Policy", "default-src 'none'; sandbox");

  return new NextResponse(response.body, {
    status: response.status,
    headers: responseHeaders
  });
}
