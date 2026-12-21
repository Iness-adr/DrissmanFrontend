// FAUX Kernel et FAUX backend pour le développement et les tests e2e. Jamais en production : il
// connecte n'importe qui avec le rôle choisi. Le protocole est inventé (docs/DECISIONS.md).
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { createEnrollmentBackend } from "./fake-enrollment.mjs";
import { createAccountBackend } from "./fake-account.mjs";
import { createManagerBackend } from "./fake-manager.mjs";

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

// --- Vitrine : données fictives ---
const uuid = (group, n) => `00000000-0000-4000-${group}-${String(n).padStart(12, "0")}`;
const money = amount => ({ amount, currency: "XAF" });
const DISTRICTS = [["Douala", "Akwa"], ["Douala", "Bonamoussadi"], ["Yaoundé", "Bastos"], ["Yaoundé", "Mvan"]];
const PUBLIC_SITES = Array.from({ length: 14 }, (_, index) => {
  const [city, district] = DISTRICTS[index % DISTRICTS.length];
  return {
    id: uuid("9000", index + 1),
    organizationId: uuid("a000", Math.floor(index / 2) + 1),
    organizationName: `Groupe fictif ${Math.floor(index / 2) + 1}`,
    name: `Auto-école fictive ${String(index + 1).padStart(2, "0")}`,
    address: { line: `${index + 1} rue des Essais`, district, city, location: { latitude: 4.05 + index / 1000, longitude: 9.7 } },
    phone: "+237600000000",
    email: "contact@exemple.cm",
    openingHours: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"].map(day => ({ day, opensAt: "08:00", closesAt: "17:00" })),
    licenceCategories: index % 3 === 0 ? ["A", "B"] : ["B"],
    verified: index % 2 === 0,
    ...(index % 4 === 3 ? {} : { averageRating: 4.2 + (index % 4) / 10, reviewCount: 12 + index })
  };
});
// Le dernier site n'a aucune offre (état vide).
const OFFERS = PUBLIC_SITES.slice(0, -1).flatMap((site, index) =>
  ["Classique", "Accélérée"].map((kind, rank) => {
    const price = 150000 + index * 5000 + rank * 40000;
    return {
      id: uuid("b000", index * 2 + rank + 1),
      siteId: site.id,
      offerVersionId: uuid("c000", index * 2 + rank + 1),
      name: `Permis B – ${kind} (site ${String(index + 1).padStart(2, "0")})`,
      licenceCategory: "B",
      minimumAge: 18,
      trainingPrice: money(price),
      examFee: money(25000),
      examFeeIncluded: rank === 1,
      totalPrice: money(rank === 1 ? price + 25000 : price),
      theoryMinutes: 1800,
      practicalMinutes: 1200 + rank * 300,
      includedServices: ["Cours de code", "Leçons de conduite"],
      excludedServices: rank === 0 ? ["Frais d’examen"] : [],
      cancellationPolicy: "Annulation possible jusqu’à 24 h avant la séance.",
      refundPolicy: "Selon les séances déjà effectuées.",
      requiredDocuments: ["IDENTITY_DOCUMENT", "MEDICAL_CERTIFICATE", "PHOTO"],
      installments: [
        { rank: 1, amount: money(100000), dueDaysAfterSubmission: 0 },
        { rank: 2, amount: money(price - 100000 + (rank === 1 ? 25000 : 0)), dueDaysAfterSubmission: 30 }
      ],
      validUntil: "2028-12-31T22:00:00Z"
    };
  })
);
const CATEGORIES = [
  { code: "A", label: "Permis A (moto)", minimumAge: 18 },
  { code: "B", label: "Permis B (voiture)", minimumAge: 18 }
];

function paginate(items, query) {
  const page = Number(query.get("page") ?? 0);
  const size = Number(query.get("size") ?? 20);
  return { items: items.slice(page * size, (page + 1) * size), page, size, totalItems: items.length };
}

const summary = query => site => ({
  id: site.id,
  organizationId: site.organizationId,
  name: site.name,
  city: site.address.city,
  district: site.address.district,
  licenceCategories: site.licenceCategories,
  verified: site.verified,
  averageRating: site.averageRating,
  reviewCount: site.reviewCount,
  ...(query.has("latitude") ? { distanceMeters: 500 + PUBLIC_SITES.indexOf(site) * 300 } : {})
});

function publicApi(url, send, response) {
  const query = url.searchParams;
  const path = url.pathname.slice("/api/v1/public".length);
  const missing = (status = 404) => send(response, status, { title: "Introuvable", status, code: "FAKE" }, "application/problem+json");
  if (path === "/licence-categories") return send(response, 200, CATEGORIES);
  if (path === "/sites") {
    const same = (value, wanted) => !wanted || value.toLowerCase() === wanted.toLowerCase();
    const found = PUBLIC_SITES.filter(
      site => same(site.address.city, query.get("city")) && same(site.address.district, query.get("district")) &&
        (!query.get("licenceCategory") || site.licenceCategories.includes(query.get("licenceCategory")))
    );
    return send(response, 200, paginate(found.map(summary(query)), query));
  }
  if (path === "/offer-comparisons") {
    const offers = query.getAll("offerIds").map(id => OFFERS.find(offer => offer.id === id));
    return offers.every(Boolean) ? send(response, 200, offers) : missing(400);
  }
  const [, kind, id, sub] = path.split("/");
  if (kind === "organizations" && sub === "sites") return send(response, 200, paginate(PUBLIC_SITES.filter(site => site.organizationId === id).map(summary(query)), query));
  if (kind === "offers") {
    const offer = OFFERS.find(item => item.id === id);
    return offer ? send(response, 200, offer) : missing();
  }
  const site = kind === "sites" && PUBLIC_SITES.find(item => item.id === id);
  if (!site) return missing();
  return send(response, 200, sub === "offers" ? paginate(OFFERS.filter(offer => offer.siteId === id), query) : site);
}

const enrollmentBackend = createEnrollmentBackend({ offers: OFFERS, port: PORT });
const managerBackend = createManagerBackend(enrollmentBackend);
const accountBackend = createAccountBackend(PORT);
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

  if (url.pathname.startsWith("/api/v1/public/")) return publicApi(url, send, response);
  if (url.pathname.startsWith("/photo/")) return accountBackend.photo(url, send, response);
  if (url.pathname.startsWith("/pay/")) return enrollmentBackend.providerPage(request, url, send, response);

  // --- Faux backend ---
  const persona = tokens.get((request.headers.authorization ?? "").replace("Bearer ", ""));
  const problem = (status, title) => send(response, status, { title, status, code: "FAKE" }, "application/problem+json");
  if (!persona) return problem(401, "Jeton absent ou inconnu");
  if (url.pathname === "/api/v1/me/context") {
    const { label, assignments } = PERSONAS[persona];
    return send(response, 200, { userId: "00000000-0000-4000-8000-0000000000ff", displayName: `Compte de test (${label})`, assignments, permissions: [] });
  }
  const token = (request.headers.authorization ?? "").replace("Bearer ", "");
  if ((await accountBackend.handle(request, url, token, send, response)) !== false) return;
  if (persona === "gerant" && (await managerBackend.handle(request, url, token, send, response)) !== false) return;
  if ((await enrollmentBackend.handle(request, url, (request.headers.authorization ?? "").replace("Bearer ", ""), send, response)) !== false) return;
  if (url.pathname === `/api/v1/organizations/${ORGANIZATION}/sites`) return send(response, 200, { items: SITES, page: 0, size: 100, totalItems: SITES.length });
  const site = SITES.find(item => url.pathname === `/api/v1/sites/${item.id}`);
  return site ? send(response, 200, site) : problem(404, "Introuvable");
}).listen(PORT, "127.0.0.1", () => console.log(`Faux Kernel sur http://127.0.0.1:${PORT}`));
