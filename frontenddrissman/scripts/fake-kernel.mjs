// FAUX Kernel et FAUX backend pour le développement et les tests e2e. Jamais en production : il
// connecte n'importe qui avec le rôle choisi. Le protocole est inventé (docs/DECISIONS.md).
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";

const PORT = Number(process.env.FAKE_KERNEL_PORT ?? 8080);
const ORGANIZATION = "00000000-0000-4000-8000-00000000000a";
const SITES = [
  { id: "00000000-0000-4000-8000-000000000001", name: "Site Akwa" },
  { id: "00000000-0000-4000-8000-000000000002", name: "Site Bonamoussadi" }
].map(site => ({ ...site, organizationId: ORGANIZATION, phone: "+237600000000", address: { city: "Douala" }, openingHours: [], licenceCategories: ["B"], status: "ACTIVE", version: 1 }));

const at = (role, index) => ({ role, organizationId: ORGANIZATION, siteId: SITES[index].id });
const PERSONAS = {
  eleve: { label: "Élève", assignments: [{ role: "ELEVE" }] },
  moniteur: { label: "Moniteur", assignments: [at("MONITEUR", 0)] },
  secretaire: { label: "Secrétaire", assignments: [at("SECRETAIRE", 0)] },
  gerant: { label: "Gérant (deux sites)", assignments: [at("GERANT", 0), at("GERANT", 1)] },
  "super-gerant": { label: "Super-gérant", assignments: [{ role: "SUPER_GERANT", organizationId: ORGANIZATION }] },
  admin: { label: "Super-administrateur", assignments: [{ role: "SUPER_ADMIN" }] },
  multiple: { label: "Gérant et moniteur", assignments: [at("GERANT", 0), at("MONITEUR", 1)] }
};

const codes = new Map();
const tokens = new Map();
const isLocal = url => URL.canParse(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
const send = (response, status, body, type = "application/json") => {
  response.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  response.end(typeof body === "string" ? body : JSON.stringify(body));
};
const redirect = (response, location) => {
  response.writeHead(302, { Location: location });
  response.end();
};
const escape = value => value.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  const query = url.searchParams;

  if (url.pathname === "/authorize") {
    if (!isLocal(query.get("redirect_uri") ?? "")) return send(response, 400, "redirect_uri non local", "text/plain");
    const persona = query.get("persona");
    if (persona && PERSONAS[persona]) {
      const code = randomBytes(16).toString("hex");
      codes.set(code, { persona, challenge: query.get("code_challenge"), redirectUri: query.get("redirect_uri") });
      const target = new URL(query.get("redirect_uri"));
      target.search = new URLSearchParams({ code, state: query.get("state") ?? "" }).toString();
      return redirect(response, target.toString());
    }
    const hidden = [...query].map(([name, value]) => `<input type="hidden" name="${escape(name)}" value="${escape(value)}">`).join("");
    const buttons = Object.entries(PERSONAS).map(([key, { label }]) => `<p><button name="persona" value="${key}">${label}</button></p>`).join("");
    return send(response, 200, `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Faux Kernel</title><h1>Faux Kernel : choisir un rôle</h1><form>${hidden}${buttons}</form>`, "text/html; charset=utf-8");
  }

  if (url.pathname === "/token" && request.method === "POST") {
    let raw = "";
    for await (const chunk of request) raw += chunk;
    const { code, codeVerifier, redirectUri } = JSON.parse(raw || "{}");
    const grant = codes.get(code);
    codes.delete(code);
    const challenge = createHash("sha256").update(String(codeVerifier)).digest("base64url");
    if (!grant || grant.challenge !== challenge || grant.redirectUri !== redirectUri) return send(response, 400, { error: "invalid_grant" });
    const accessToken = `fake.${randomBytes(24).toString("base64url")}`;
    tokens.set(accessToken, grant.persona);
    return send(response, 200, { accessToken, expiresInSeconds: 3600 });
  }

  if (url.pathname === "/logout") {
    const target = query.get("return_to") ?? "";
    return isLocal(target) ? redirect(response, target) : send(response, 400, "return_to non local", "text/plain");
  }

  if (url.pathname === "/health") return send(response, 200, { status: "ok" });

  // --- Faux backend ---
  const persona = tokens.get((request.headers.authorization ?? "").replace("Bearer ", ""));
  const problem = (status, title) => send(response, status, { title, status, code: "FAKE" }, "application/problem+json");
  if (!persona) return problem(401, "Jeton absent ou inconnu");
  if (url.pathname === "/api/v1/me/context") {
    const { label, assignments } = PERSONAS[persona];
    return send(response, 200, { userId: "00000000-0000-4000-8000-0000000000ff", displayName: `Compte de test (${label})`, assignments, permissions: [] });
  }
  if (url.pathname === `/api/v1/organizations/${ORGANIZATION}/sites`) return send(response, 200, { items: SITES, page: 0, size: 100, totalItems: SITES.length });
  const site = SITES.find(item => url.pathname === `/api/v1/sites/${item.id}`);
  return site ? send(response, 200, site) : problem(404, "Introuvable");
}).listen(PORT, "127.0.0.1", () => console.log(`Faux Kernel sur http://127.0.0.1:${PORT}`));
