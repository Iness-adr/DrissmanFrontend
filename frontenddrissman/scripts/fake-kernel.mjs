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
    address: { line: `${index + 1} rue des Essais`, district, city, location: { latitude: 4.03 + (index % 4) * 0.03, longitude: 9.68 + index * 0.012 } },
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
// Marché de démonstration de l'accueil (maquette 05) : 21 auto-écoles vérifiées, affichées en premier.
const KINDS = ["Classique", "Confort", "Premium", "Accélérée", "Intensive", "Soirée"];
const AREAS = ["Bastos", "Mvan", "Essos", "Mokolo", "Biyem-Assi"];
const MARKET = [
  ["Le Progrès", "Bastos", 4.7, 1240, 280000], ["Horizon", "Mvan", 4.6, 980, 270000], ["Étoile", "Essos", 4.5, 743, 260000],
  ["Universelle", "Biyem-Assi", 4.4, 632, 250000], ["Conduite Plus", "Mokolo", 4.3, 487, 240000], ["Moderne", "Nkolbisson", 4.2, 421, 230000],
  ...["Excellence", "Avenir", "Sérénité", "Capitale", "Prestige", "Réussite", "Confiance", "Liberté", "Trajectoire", "Volant d’Or", "La Référence", "Boussole", "Élan", "Harmonie", "Pionnière"]
    .map((name, index) => [name, AREAS[index % AREAS.length], 4 + (index % 2) / 10, 300 - index * 11, 225000 - index * 2000])
];
PUBLIC_SITES.push(...MARKET.map(([name, district, rating, reviews], index) => ({
  ...PUBLIC_SITES.at(-1),
  id: uuid("9100", index + 1),
  organizationId: uuid("a100", index + 1),
  organizationName: `Auto-École ${name}`,
  name: `Auto-École ${name}`,
  address: { line: `${index + 1} avenue de la Démonstration`, district, city: "Yaoundé", location: { latitude: 3.83 + (index % 5) * 0.02, longitude: 11.47 + Math.floor(index / 5) * 0.025 + (index % 2) * 0.01 } },
  verified: true,
  averageRating: rating,
  reviewCount: reviews
})));
// Assez d'offres pour atteindre 120 avec les 14 offres des auto-écoles vérifiées déjà présentes.
MARKET.forEach(([name, , , , price], index) => {
  for (let rank = 0; rank < (index === 0 ? 6 : 5); rank++) {
    const total = price + rank * 15000;
    OFFERS.push({
      ...OFFERS[0], id: uuid("b100", index * 10 + rank + 1), siteId: uuid("9100", index + 1), offerVersionId: uuid("c100", index * 10 + rank + 1),
      // La première auto-école propose aussi la moto.
      ...(index === 0 && rank === 5 ? { licenceCategory: "A", minimumAge: 16, practicalMinutes: 900 } : {}),
      name: index === 0 && rank === 5 ? `Permis A – Moto (${name})` : `Permis B – ${KINDS[rank]} (${name})`, practicalMinutes: 1200 + rank * 180, trainingPrice: money(total - 25000), examFeeIncluded: true, totalPrice: money(total), excludedServices: [],
      // La dernière auto-école se paie en une fois, pour que le filtre « Paiement échelonné » ait un effet.
      installments: index === MARKET.length - 1
        ? [{ rank: 1, amount: money(total), dueDaysAfterSubmission: 0 }]
        : [{ rank: 1, amount: money(100000), dueDaysAfterSubmission: 0 }, { rank: 2, amount: money(total - 100000), dueDaysAfterSubmission: 30 }]
    });
  }
});

const PITCHES = ["Une formation complète pour réussir votre permis.", "Un accompagnement renforcé pour plus de confiance.", "La formule complète, avec le plus d’heures de conduite."];
OFFERS.forEach((offer, index) => {
  Object.assign(offer, {
    photoUrl: offer.licenceCategory === "A" ? "/images/showcase/moto.jpg" : `/images/showcase/car-${(index % 4) + 1}.jpg`,
    description: PITCHES[offer.name.includes("Confort") ? 1 : offer.name.includes("Premium") ? 2 : 0],
    validityMonths: 24,
    popular: offer.name.includes("Classique")
  });
});
PUBLIC_SITES.filter(site => OFFERS.some(offer => offer.siteId === site.id && offer.licenceCategory === "A")).forEach(site => (site.licenceCategories = ["B", "A"]));

/** Photos de formation (voir public/images/showcase/CREDITS.md). */
const SCHOOL_PHOTOS = ["en-ville", "voitures", "permis-moto", "poids-lourd", "double-commande"];
const schoolPhoto = index => `/images/showcase/formation-${SCHOOL_PHOTOS[index % SCHOOL_PHOTOS.length]}.jpg`;

/** Contenu de la fiche publique (données de démonstration). */
const profile = site => {
  const rank = PUBLIC_SITES.indexOf(site);
  const car = n => `/images/showcase/car-${n}.jpg`;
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
    team: [{ name: "M. Exemple Un", role: "Moniteur de conduite" }, { name: "Mme Exemple Deux", role: "Monitrice de code" }, { name: "Mme Exemple Trois", role: "Secrétaire" }],
    vehicles: [{ label: "Berline école n° 1", licenceCategory: "B", photoUrl: car(1) }, { label: "Berline école n° 2", licenceCategory: "B", photoUrl: car(2) }, ...(site.licenceCategories.includes("A") ? [{ label: "Moto école", licenceCategory: "A", photoUrl: "/images/showcase/moto.jpg" }] : [])],
    faq: [{ question: "Quand puis-je commencer ?", answer: "Dès que votre dossier est validé par l’auto-école." }, { question: "Puis-je payer en plusieurs fois ?", answer: "Oui, lorsque l’offre prévoit un échéancier." }]
  };
};

/** Heure de Douala : UTC+1, sans heure d'été. */
const openNow = site => {
  const now = new Date(Date.now() + 3_600_000);
  const day = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][now.getUTCDay()];
  const time = now.toISOString().slice(11, 16);
  return site.openingHours.some(slot => slot.day === day && slot.opensAt <= time && time < slot.closesAt);
};
const siteOffers = site => OFFERS.filter(offer => offer.siteId === site.id);

/** Photo d'illustration et prix d'appel d'un site. */
const extras = site => {
  const prices = OFFERS.filter(offer => offer.siteId === site.id).map(offer => offer.totalPrice.amount);
  return { photoUrl: schoolPhoto(PUBLIC_SITES.indexOf(site)), ...(prices.length ? { startingPrice: money(Math.min(...prices)) } : {}) };
};
const matches = query => site =>
  (!query.get("city") || site.address.city.toLowerCase() === query.get("city").toLowerCase()) &&
  (!query.get("district") || site.address.district.toLowerCase() === query.get("district").toLowerCase()) &&
  (query.get("verified") !== "true" || site.verified) &&
  (!query.get("minRating") || (site.averageRating ?? 0) >= Number(query.get("minRating"))) &&
  (!query.get("maxPrice") || siteOffers(site).some(offer => offer.totalPrice.amount <= Number(query.get("maxPrice")))) &&
  (query.get("examFeeIncluded") !== "true" || siteOffers(site).some(offer => offer.examFeeIncluded)) &&
  (query.get("openNow") !== "true" || openNow(site)) &&
  (query.getAll("licenceCategories").length === 0 || query.getAll("licenceCategories").some(code => site.licenceCategories.includes(code))) &&
  (query.get("installments") !== "true" || OFFERS.some(offer => offer.siteId === site.id && offer.installments.length > 1));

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
  ...extras(site),
  ...(site.address.location ? { location: site.address.location } : {}),
  ...(query.has("latitude") ? { distanceMeters: 500 + PUBLIC_SITES.indexOf(site) * 300 } : {})
});

function publicApi(url, send, response) {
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
    return send(response, 200, paginate(OFFERS.filter(offer => ids.has(offer.siteId)).sort((a, b) => reviews(b) - reviews(a)), query));
  }
  if (path === "/locations") {
    const cities = [...new Set(PUBLIC_SITES.map(site => site.address.city))].sort();
    return send(response, 200, cities.map(city => ({ city, districts: [...new Set(PUBLIC_SITES.filter(site => site.address.city === city).map(site => site.address.district))].sort() })));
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
  if (sub === "offers") return send(response, 200, paginate(siteOffers(site), query));
  if (sub === "reviews") {
    const comments = ["Moniteurs patients et ponctuels.", "Bon suivi, dossier traité rapidement.", "Les horaires du samedi seraient un plus."];
    return send(response, 200, paginate(site.reviewCount ? comments.map((comment, index) => ({ id: uuid("d100", index + 1), rating: 5 - (index % 3), comment, moderated: true, publishedAt: `2026-11-0${index + 1}T10:00:00Z` })) : [], query));
  }
  return send(response, 200, { ...site, ...profile(site) });
}

const enrollmentBackend = createEnrollmentBackend({ offers: OFFERS, port: PORT });
const managerBackend = createManagerBackend(enrollmentBackend);
const accountBackend = createAccountBackend(PORT);
const instructorBackend = createInstructorBackend(enrollmentBackend);
const applications = [];
const schoolBackend = createSchoolBackend(applications);
const adminBackend = createAdminBackend({ organizationId: ORGANIZATION, sites: SITES, applications });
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

  if (url.pathname === "/api/v1/public/organization-plans") return send(response, 200, PLANS);
  if (url.pathname === "/api/v1/public/contact-messages" && request.method === "POST") {
    // Le message n'est ni conservé ni journalisé : il contient des données personnelles.
    request.resume();
    response.writeHead(202).end();
    return;
  }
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
  if ((await schoolBackend.handle(request, url, token, send, response)) !== false) return;
  if ((persona === "admin" || persona === "super-gerant") && (await adminBackend.handle(request, url, token, persona, send, response)) !== false) return;
  if (persona === "moniteur" && (await instructorBackend.handle(request, url, token, send, response)) !== false) return;
  if ((await enrollmentBackend.handle(request, url, (request.headers.authorization ?? "").replace("Bearer ", ""), send, response)) !== false) return;
  if (url.pathname === `/api/v1/organizations/${ORGANIZATION}/sites`) return send(response, 200, { items: SITES, page: 0, size: 100, totalItems: SITES.length });
  const site = SITES.find(item => url.pathname === `/api/v1/sites/${item.id}`);
  return site ? send(response, 200, site) : problem(404, "Introuvable");
}).listen(PORT, "127.0.0.1", () => console.log(`Faux Kernel sur http://127.0.0.1:${PORT}`));
