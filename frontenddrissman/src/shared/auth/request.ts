/** Chemin interne sûr pour une redirection après connexion (jamais un autre site). */
export function safeNextPath(next: string | null | undefined, fallback = "/espace"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001f]/.test(next)) return fallback;
  return next;
}

/**
 * Vrai si la requête vient de nos propres pages. `SameSite` ne suffit pas : les autres applications
 * de yowyob.com sont « same-site ».
 */
export function isSameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  return origin !== null && host !== null && URL.canParse(origin) && new URL(origin).host === host;
}
