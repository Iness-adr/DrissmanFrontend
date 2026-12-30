// FAUX Kernel et FAUX backend pour le développement et les tests e2e. Jamais en production : il
// connecte n'importe qui avec le rôle choisi. Le protocole est inventé (docs/DECISIONS.md).
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { createEnrollmentBackend } from "./fake-enrollment.mjs";
import { createAccountBackend } from "./fake-account.mjs";
import { createManagerBackend } from "./fake-manager.mjs";
import { createInstructorBackend } from "./fake-instructor.mjs";
import { createAdminBackend } from "./fake-admin.mjs";
import { createSchoolBackend, PLANS } from "./fake-school.mjs";
import { money } from "./fake-finance.mjs";
import { assignmentsOf, managedSite, PERSONAS, publicOffer, seedWorld, uuid } from "./fake-seed.mjs";
import { refusal } from "./fake-access.mjs";
import { createStore } from "./fake-store.mjs";

const PORT = Number(process.env.FAKE_KERNEL_PORT ?? 8080);
// --- Vitrine
/** Photos de formation (voir public/images/showcase/CREDITS.md). */
const SCHOOL_PHOTOS = ["en-ville", "voitures", "permis-moto", "poids-lourd", "double-commande"];
const schoolPhoto = index => `/images/showcase/formation-${SCHOOL_PHOTOS[index % SCHOOL_PHOTOS.length]}.jpg`;
const VEHICLE_PHOTOS = { A: "/images/showcase/moto.jpg", C: "/images/showcase/formation-poids-lourd.jpg" };
const JOBS = { GERANT: "Gérant", MONITEUR: "Moniteur de conduite", SECRETAIRE: "Secrétariat" };

/** Heure de Douala : UTC+1, sans heure d'été. */
const openNow = site => {
  const now = new Date(Date.now() + 3_600_000);
  const day = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][now.getUTCDay()];
  const time = now.toISOString().slice(11, 16);
  return site.openingHours.some(slot => slot.day === day && slot.opensAt <= time && time < slot.closesAt);
};

const CATEGORIES = [
  { code: "A", label: "Permis A (moto)", minimumAge: 18 },
  { code: "B", label: "Permis B (voiture)", minimumAge: 18 },
  { code: "C", label: "Permis C (poids lourd)", minimumAge: 21 }
];

function paginate(items, query) {
  const page = Number(query.get("page") ?? 0);
  const size = Number(query.get("size") ?? 20);
  return { items: items.slice(page * size, (page + 1) * size), page, size, totalItems: items.length };
}

/** Lectures publiques : seulement les auto-écoles actives et les offres publiées. */
function publicApi(world, url, send, response) {
  const active = new Set(world.organizations.filter(item => item.status === "ACTIVE").map(item => item.id));
  const PUBLIC_SITES = world.sites.filter(site => active.has(site.organizationId));
  const OFFERS = world.offers.filter(offer => offer.status === "PUBLISHED" && PUBLIC_SITES.some(site => site.id === offer.siteId));
  const siteOffers = site => OFFERS.filter(offer => offer.siteId === site.id);

  /** Photo d'illustration et prix d'appel d'un site. */
  const extras = site => {
    const prices = OFFERS.filter(offer => offer.siteId === site.id).map(offer => offer.totalPrice.amount);
    return { photoUrl: schoolPhoto(PUBLIC_SITES.indexOf(site)), ...(prices.length ? { startingPrice: money(Math.min(...prices)) } : {}) };
  };
  const matches = query => site =>
    (!query.get("city") || site.address.city.toLowerCase() === query.get("city").toLowerCase()) &&
    (!query.get("district") || site.address.district?.toLowerCase() === query.get("district").toLowerCase()) &&
    (query.get("verified") !== "true" || site.verified) &&
    (!query.get("minRating") || (site.averageRating ?? 0) >= Number(query.get("minRating"))) &&
    (!query.get("maxPrice") || siteOffers(site).some(offer => offer.totalPrice.amount <= Number(query.get("maxPrice")))) &&
    (query.get("examFeeIncluded") !== "true" || siteOffers(site).some(offer => offer.examFeeIncluded)) &&
    (query.get("openNow") !== "true" || openNow(site)) &&
    (query.getAll("licenceCategories").length === 0 || query.getAll("licenceCategories").some(code => site.licenceCategories.includes(code))) &&
    (query.get("installments") !== "true" || OFFERS.some(offer => offer.siteId === site.id && offer.installments.length > 1));

  /** Contenu de la fiche publique (données de démonstration). */
  const profile = site => {
    const rank = PUBLIC_SITES.indexOf(site);
    const car = n => `/images/showcase/car-${n}.jpg`;
    const staff = world.assignments.filter(item => item.siteId === site.id && !item.revokedAt).map(item => ({ name: item.user.displayName, role: JOBS[item.role] }));
    const fleet = world.vehicles.filter(item => item.siteId === site.id).map((item, index) => ({ label: `${item.brand ?? "Véhicule"} ${item.model ?? ""}`.trim(), licenceCategory: item.licenceCategories[0], photoUrl: VEHICLE_PHOTOS[item.licenceCategories[0]] ?? car((index % 4) + 1) }));
    const total = site.reviewCount ?? 0;
    const shares = [0.76, 0.14, 0.05, 0.03, 0.02].map(share => Math.round(total * share));
    shares[0] += total - shares.reduce((sum, count) => sum + count, 0);
    return {
      photos: [schoolPhoto(rank), schoolPhoto(rank + 1), car((rank % 4) + 1), schoolPhoto(rank + 2), car(((rank + 1) % 4) + 1)],
      description: `${site.name}, votre partenaire pour une conduite sûre et responsable au Cameroun. Nous vous accompagnons du code à la route jusqu’à l’obtention de votre permis.`,
      highlights: ["Formation moderne", "Moniteurs qualifiés", "Véhicules récents", "Suivi personnalisé"],
      yearsExperience: 10,
      successRate: 95,
      ratingBreakdown: shares,
      // Le personnel et les véhicules réels du site, s'il en a dans les données de démonstration.
      team: staff.length > 0 ? staff : [{ name: "M. Exemple Un", role: "Moniteur de conduite" }, { name: "Mme Exemple Deux", role: "Monitrice de conduite" }, { name: "Mme Exemple Trois", role: "Secrétaire" }],
      vehicles: fleet.length > 0 ? fleet : [{ label: "Berline école n° 1", licenceCategory: "B", photoUrl: car(1) }, { label: "Berline école n° 2", licenceCategory: "B", photoUrl: car(2) }, ...(site.licenceCategories.includes("A") ? [{ label: "Moto école", licenceCategory: "A", photoUrl: "/images/showcase/moto.jpg" }] : [])],
      faq: [{ question: "Quand puis-je commencer ?", answer: "Dès que votre dossier est validé par l’auto-école." }, { question: "Puis-je payer en plusieurs fois ?", answer: "Oui, lorsque l’offre prévoit un échéancier." }]
    };
  };

  const summary = query => site => ({
    id: site.id,
    organizationId: site.organizationId,
    name: site.name,
    city: site.address.city,
    district: site.address.district,
    licenceCategories: site.licenceCategories,
    verified: Boolean(site.verified),
    averageRating: site.averageRating,
    reviewCount: site.reviewCount,
    ...extras(site),
    ...(site.address.location ? { location: site.address.location } : {}),
    ...(query.has("latitude") ? { distanceMeters: 500 + PUBLIC_SITES.indexOf(site) * 300 } : {})
  });

  const query = url.searchParams;
  const path = url.pathname.slice("/api/v1/public".length);
  const missing = (status = 404) => send(response, status, { title: "Introuvable", status, code: "FAKE" }, "application/problem+json");
  if (path === "/licence-categories") return send(response, 200, CATEGORIES);
  if (path === "/sites") {
    // Essais : la latitude 89 simule la panne du service cartographique.
    if (query.get("latitude") === "89") return send(response, 503, { type: "about:blank", title: "Service cartographique indisponible", status: 503, code: "MAP_SERVICE_UNAVAILABLE" }, "application/problem+json");
    const found = PUBLIC_SITES.filter(site => matches(query)(site) && (!query.get("licenceCategory") || site.licenceCategories.includes(query.get("licenceCategory"))));
    // Pertinence : les auto-écoles les plus commentées d'abord ; sinon, ordre d'enregistrement.
    const price = site => Math.min(...siteOffers(site).map(offer => offer.totalPrice.amount));
    if (query.get("sort") === "rating") found.sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0));
    if (query.get("sort") === "price") found.sort((a, b) => price(a) - price(b));
    if (query.get("sort") === "relevance") found.sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    return send(response, 200, paginate(found.map(summary(query)), query));
  }
  if (path === "/offers") {
    const ids = new Set(PUBLIC_SITES.filter(matches(query)).map(site => site.id));
    // Les auto-écoles les plus commentées d'abord, comme pour les sites.
    const reviews = offer => PUBLIC_SITES.find(site => site.id === offer.siteId)?.reviewCount ?? 0;
    return send(response, 200, paginate(OFFERS.filter(offer => ids.has(offer.siteId)).sort((a, b) => reviews(b) - reviews(a)).map(publicOffer), query));
  }
  if (path === "/locations") {
    const cities = [...new Set(PUBLIC_SITES.map(site => site.address.city))].sort();
    return send(response, 200, cities.map(city => ({ city, districts: [...new Set(PUBLIC_SITES.filter(site => site.address.city === city).map(site => site.address.district).filter(Boolean))].sort() })));
  }
  if (path === "/offer-comparisons") {
    const offers = query.getAll("offerIds").map(id => OFFERS.find(offer => offer.id === id));
    return offers.every(Boolean) ? send(response, 200, offers.map(publicOffer)) : missing(400);
  }
  const [, kind, id, sub] = path.split("/");
  if (kind === "organizations" && sub === "sites") return send(response, 200, paginate(PUBLIC_SITES.filter(site => site.organizationId === id).map(summary(query)), query));
  if (kind === "offers") {
    const offer = OFFERS.find(item => item.id === id);
    return offer ? send(response, 200, publicOffer(offer)) : missing();
  }
  const site = kind === "sites" && PUBLIC_SITES.find(item => item.id === id);
  if (!site) return missing();
  if (sub === "offers") return send(response, 200, paginate(siteOffers(site).map(publicOffer), query));
  if (sub === "reviews") {
    const comments = ["Moniteurs patients et ponctuels.", "Bon suivi, dossier traité rapidement.", "Les horaires du samedi seraient un plus."];
    return send(response, 200, paginate(site.reviewCount ? comments.map((comment, index) => ({ id: uuid("d100", index + 1), rating: 5 - (index % 3), comment, moderated: true, publishedAt: `2026-11-0${index + 1}T10:00:00Z` })) : [], query));
  }
  return send(response, 200, { ...site, ...profile(site) });
}

const store = createStore({ seed: seedWorld, isolated: process.env.FAKE_DEMO_MODE === "isolated" });
const enrollmentBackend = createEnrollmentBackend(PORT);
const managerBackend = createManagerBackend(enrollmentBackend);
const accountBackend = createAccountBackend(PORT);
const instructorBackend = createInstructorBackend();
const schoolBackend = createSchoolBackend();
const adminBackend = createAdminBackend();
const codes = new Map();
/** Comptes proposés : les comptes techniques n'apparaissent qu'en mode isolé (tests). */
const personas = Object.fromEntries(Object.entries(PERSONAS).filter(([, persona]) => store.isolated || !persona.testOnly));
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
    if (persona && personas[persona]) {
      const code = randomBytes(16).toString("hex");
      // Un test nomme son monde par un cookie pour y connecter plusieurs profils.
      const world = /(?:^|;\s*)fake_world=([\w-]+)/.exec(request.headers.cookie ?? "")?.[1];
      codes.set(code, { persona, world, challenge: query.get("code_challenge"), redirectUri: query.get("redirect_uri") });
      const target = new URL(query.get("redirect_uri"));
      target.search = new URLSearchParams({ code, state: query.get("state") ?? "" }).toString();
      return redirect(response, target.toString());
    }
    const hidden = [...query].map(([name, value]) => `<input type="hidden" name="${escape(name)}" value="${escape(value)}">`).join("");
    const buttons = Object.entries(personas).map(([key, { label, user, hint }]) => `<li><button name="persona" value="${key}">${label}</button> <span><strong>${user.displayName}</strong>${hint ? ` : ${hint}` : ""}</span></li>`).join("");
    // Remise à zéro : seulement en démonstration, où toutes les connexions partagent les mêmes données.
    const reset = store.isolated ? "" : `<h2>Données de démonstration</h2><p>Tous les profils partagent les mêmes données. Elles restent en mémoire jusqu’à l’arrêt du programme.</p>${query.has("reset") ? '<p role="status">Les données de départ sont rétablies.</p>' : ""}<form method="post" action="/reset">${hidden}<button>Réinitialiser les données de démonstration</button></form>`;
    const style = "body{font:16px/1.5 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#1b1b1b;background:#fff}ul{list-style:none;padding:0}li{margin:.75rem 0;display:flex;flex-wrap:wrap;gap:.5rem 1rem;align-items:center}button{font:inherit;min-height:44px;padding:0 1rem;cursor:pointer}li button{min-width:13rem}";
    return send(response, 200, `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Faux Kernel</title><style>${style}</style><h1>Faux Kernel : choisir un rôle</h1><form>${hidden}<ul>${buttons}</ul></form>${reset}`, "text/html; charset=utf-8");
  }

  if (url.pathname === "/reset" && request.method === "POST" && !store.isolated) {
    // Seule la page de connexion peut remettre à zéro, pas un autre site ouvert dans le navigateur.
    if (request.headers.origin !== `http://${request.headers.host}`) return send(response, 403, "Origine refusée", "text/plain");
    let raw = "";
    for await (const chunk of request) raw += chunk;
    const back = new URLSearchParams(raw);
    back.set("reset", "1");
    store.reset();
    return redirect(response, `/authorize?${back}`);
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
    store.open(accessToken, personas[grant.persona], grant.world);
    return send(response, 200, { accessToken, expiresInSeconds: 3600 });
  }

  if (url.pathname === "/logout") {
    const target = query.get("return_to") ?? "";
    return isLocal(target) ? redirect(response, target) : send(response, 400, "return_to non local", "text/plain");
  }

  if (url.pathname === "/health") return send(response, 200, { status: "ok" });

  if (url.pathname === "/api/v1/public/organization-plans") return send(response, 200, PLANS);
  if (url.pathname === "/api/v1/public/contact-messages" && request.method === "POST") {
    // Le message n'est ni conservé ni journalisé : il contient des données personnelles.
    request.resume();
    response.writeHead(202).end();
    return;
  }
  if (url.pathname.startsWith("/api/v1/public/")) return publicApi(store.publicWorld(), url, send, response);
  if (url.pathname.startsWith("/photo/")) return accountBackend.photo(url, send, response);
  if (url.pathname.startsWith("/pay/")) return enrollmentBackend.providerPage(request, url, send, response);

  // --- Faux backend ---
  const session = store.session((request.headers.authorization ?? "").replace("Bearer ", ""));
  const problem = (status, title) => send(response, status, { title, status, code: "FAKE" }, "application/problem+json");
  if (!session) return problem(401, "Jeton absent ou inconnu");
  const { world, persona } = session;
  const assignments = assignmentsOf(world, persona);
  Object.assign(session, { assignments });
  // Les routes d'essai ne font pas partie du contrat : elles n'existent qu'en mode isolé.
  const denied = url.pathname.includes("/__test") ? (store.isolated ? null : 404) : refusal(session, request.method, url.pathname);
  if (denied) {
    console.log(`Refus ${denied} : ${persona.label} → ${request.method} ${url.pathname}`);
    return problem(denied, denied === 403 ? "Action non autorisée pour ce rôle" : "Introuvable");
  }
  if (url.pathname === "/api/v1/me/context") return send(response, 200, { userId: persona.user.id, displayName: persona.user.displayName, assignments, permissions: [] });
  if ((await accountBackend.handle(request, url, session, send, response)) !== false) return;
  if ((await schoolBackend.handle(request, url, session, send, response)) !== false) return;
  if ((await adminBackend.handle(request, url, session, send, response)) !== false) return;
  if ((await managerBackend.handle(request, url, session, send, response)) !== false) return;
  if ((await instructorBackend.handle(request, url, session, send, response)) !== false) return;
  if ((await enrollmentBackend.handle(request, url, session, send, response)) !== false) return;
  const site = world.sites.find(item => url.pathname === `/api/v1/sites/${item.id}`);
  return site ? send(response, 200, managedSite(site)) : problem(404, "Introuvable");
}).listen(PORT, "127.0.0.1", () => console.log(`Faux Kernel sur http://127.0.0.1:${PORT}`));
