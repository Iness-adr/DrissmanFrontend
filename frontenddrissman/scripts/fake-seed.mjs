// Données de départ d'un monde de démonstration (développement et tests seulement). Tout est fictif.
// Un seul jeu de données relie les espaces : organisation → site → offre → inscription → pièces, paiements, séances.
// Les dates sont relatives au jour de démarrage, pour qu'il y ait toujours des séances aujourd'hui.

import { applyPayment, iso, money, openAccount, openRefund } from "./fake-finance.mjs";
import { notify, tell } from "./fake-notifications.mjs";
import { addInstructorAbsence, addJustification, recordAbsence } from "./fake-absences.mjs";
import { creditQuotas, debitLesson } from "./fake-planning.mjs";

/** Identifiant fixe : le même d'un démarrage à l'autre. */
export const uuid = (group, n) => `00000000-0000-4000-${group}-${String(n).padStart(12, "0")}`;
export const DOCUMENT_TYPES = ["IDENTITY_DOCUMENT", "MEDICAL_CERTIFICATE", "PHOTO", "OTHER"];
/** Liste de base au départ, la même pour chaque permis. L'administration en publie de nouvelles versions. */
const REQUIRED_DOCUMENTS = DOCUMENT_TYPES.slice(0, 3);
/** Frais d'examen par permis (fictifs) : ils diffèrent, pour qu'un montant écrit en dur se voie. */
const EXAM_FEE = { A: 20000, B: 25000, C: 50000 };
/** Prix d'une offre : le total est toujours la somme des deux montants (décision 3). */
export const pricing = (trainingPrice, examFee) => ({ trainingPrice: money(trainingPrice), examFee: money(examFee), totalPrice: money(trainingPrice + examFee) });
/** Prix et échéancier d'un total affiché : 100 000 à la soumission, le reste à 30 jours. */
const priced = (total, category) => ({ ...pricing(total - EXAM_FEE[category], EXAM_FEE[category]), installments: inTwo(total) });
const inTwo = total => [{ rank: 1, amount: money(100000), dueDaysAfterSubmission: 0 }, { rank: 2, amount: money(total - 100000), dueDaysAfterSubmission: 30 }];

/** Liste de base en vigueur pour un permis, puis pièces ajoutées par l'offre. */
export function requiredFor(world, { licenceCategory, additionalDocuments = [] }) {
  const current = world.documentRequirements.filter(item => item.licenceCategory === licenceCategory && Date.parse(item.effectiveFrom) <= Date.now()).sort((a, b) => b.versionNumber - a.versionNumber)[0];
  const wanted = new Set([...(current?.documents ?? []), ...additionalDocuments]);
  return DOCUMENT_TYPES.filter(type => wanted.has(type));
}
const DAY = 86_400_000;
const daysAgo = days => iso(Date.now() - days * DAY);

/** Jour (0 = aujourd'hui) et heure de Douala (UTC+1, sans heure d'été) en millisecondes. */
export function doualaTime(days, hour) {
  const date = new Date(Date.now() + 3_600_000 + days * DAY);
  date.setUTCHours(hour - 1, 0, 0, 0);
  return date.getTime();
}

// --- L'auto-école de démonstration : une organisation, trois sites publics de la vitrine
export const ORGANIZATION = uuid("a000", 1);
export const [AKWA, BONAMOUSSADI, BASTOS] = [1, 2, 3].map(n => uuid("9000", n));
const DEMO_SITES = ["Akwa", "Bonamoussadi", "Bastos"];

// --- Personnes. Une personne = un identifiant, partout.
const person = (n, firstName, lastName) => ({ id: uuid("8100", n), firstName, lastName, displayName: `${firstName} ${lastName}` });
export const PEOPLE = {
  admin: person(1, "Équipe", "Drissman"),
  owner: person(2, "Victor", "Manga"),
  manager: person(3, "Serge", "Etoa"),
  managerB: person(4, "Irène", "Bella"),
  managerC: person(5, "Alain", "Zogo"),
  secretary: person(6, "Clarisse", "Ngo"),
  instructor: person(7, "Paul", "Kamga"),
  instructorC: person(8, "Estelle", "Fouda"),
  instructorB: person(9, "Marc", "Ewane"),
  instructorBastos: person(10, "Diane", "Atangana"),
  newStudent: person(20, "Junior", "Mballa"),
  student: person(21, "Awa", "Ndongo"),
  technical: person(90, "Compte", "Technique")
};

const at = (role, siteId) => ({ role, organizationId: ORGANIZATION, siteId });
/**
 * Comptes proposés à la connexion. Sans `assignments`, les droits viennent des affectations du monde.
 * `testOnly` : compte technique, proposé seulement en mode isolé (tests).
 */
export const PERSONAS = {
  eleve: { label: "Élève", hint: "inscription active, séances et paiements en cours", user: PEOPLE.student, student: true },
  "nouvel-eleve": { label: "Nouvel élève", hint: "aucun dossier : parcours d’inscription complet", user: PEOPLE.newStudent, student: true },
  moniteur: { label: "Moniteur", hint: "séances du jour et élèves, site d’Akwa", user: PEOPLE.instructor },
  secretaire: { label: "Secrétaire", hint: "pièces et dossiers, site d’Akwa", user: PEOPLE.secretary },
  gerant: { label: "Gérant", hint: "offres, planning, inscriptions et suivi des paiements, site d’Akwa", user: PEOPLE.manager },
  "super-gerant": { label: "Super-gérant", hint: "les trois sites de l’Auto-école Démo", user: PEOPLE.owner },
  admin: { label: "Super-administrateur", hint: "toute la plateforme", user: PEOPLE.admin },
  "autre-moniteur": { label: "Autre moniteur", user: PEOPLE.instructorC, testOnly: true },
  "autre-gerant": { label: "Gérant (autre site)", user: PEOPLE.managerB, testOnly: true },
  "deux-sites": { label: "Gérant (deux sites)", user: PEOPLE.technical, testOnly: true, assignments: [at("GERANT", AKWA), at("GERANT", BONAMOUSSADI)] }
};

/** Sites et offres : ce que montre la vitrine, et ce que gèrent les espaces. */
function buildCatalogue() {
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
        ...priced(price + EXAM_FEE.B, "B"),
        theoryMinutes: 1800,
        practicalMinutes: 1200 + rank * 300,
        includedServices: ["Cours de code", "Leçons de conduite"],
        excludedServices: [],
        cancellationPolicy: "Annulation possible jusqu’à 24 h avant la séance.",
        refundPolicy: "Selon les séances déjà effectuées.",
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
  // De quoi remplir les pages d'offres.
  MARKET.forEach(([name, , , , price], index) => {
    for (let rank = 0; rank < (index === 0 ? 6 : 5); rank++) {
      const total = price + rank * 15000;
      const moto = index === 0 && rank === 5;
      OFFERS.push({
        ...OFFERS[0], id: uuid("b100", index * 10 + rank + 1), siteId: uuid("9100", index + 1), offerVersionId: uuid("c100", index * 10 + rank + 1),
        // La première auto-école propose aussi la moto.
        ...(moto ? { licenceCategory: "A", minimumAge: 16, practicalMinutes: 900 } : {}),
        name: moto ? `Permis A – Moto (${name})` : `Permis B – ${KINDS[rank]} (${name})`, ...(moto ? {} : { practicalMinutes: 1200 + rank * 180 }), ...priced(total, moto ? "A" : "B"),
        // La dernière auto-école se paie en une fois, pour que le filtre « Paiement échelonné » ait un effet.
        ...(index === MARKET.length - 1 ? { installments: [{ rank: 1, amount: money(total), dueDaysAfterSubmission: 0 }] } : {})
      });
    }
  });
  

  // Les trois premiers sites forment l'auto-école de démonstration.
  PUBLIC_SITES.slice(0, 3).forEach((site, index) => Object.assign(site, { organizationId: ORGANIZATION, organizationName: "Auto-école Démo", name: `Auto-école Démo – ${DEMO_SITES[index]}`, verified: true }));
  for (const offer of OFFERS) DEMO_SITES.forEach((name, index) => (offer.name = offer.name.replace(`(site 0${index + 1})`, `(${name})`)));

  // Moto et poids lourd : une offre de plus pour les sites concernés.
  const extra = (n, site, licenceCategory, title, total, minutes) => {
    const place = site.name.replace("Auto-école Démo – ", "").replace("Auto-École ", "").replace("Auto-école fictive ", "site ");
    OFFERS.push({
      ...OFFERS[0], id: uuid("b200", n), siteId: site.id, offerVersionId: uuid("c200", n), licenceCategory, minimumAge: licenceCategory === "C" ? 21 : 16,
      name: `Permis ${licenceCategory} – ${title} (${place})`, practicalMinutes: minutes, ...priced(total, licenceCategory)
    });
  };
  [3, 6, 9, 12].forEach((index, n) => extra(n + 1, PUBLIC_SITES[index], "A", "Moto", 175000, 900));
  [0, 15, 20].forEach((index, n) => extra(n + 11, PUBLIC_SITES[index], "C", "Poids lourd", 350000 - n * 10000, 1500));

  const PITCHES = ["Une formation complète pour réussir votre permis.", "Un accompagnement renforcé pour plus de confiance.", "La formule complète, avec le plus d’heures de conduite."];
  OFFERS.forEach((offer, index) => {
    Object.assign(offer, {
      photoUrl: { A: "/images/showcase/moto.jpg", C: "/images/showcase/formation-poids-lourd.jpg" }[offer.licenceCategory] ?? `/images/showcase/car-${(index % 4) + 1}.jpg`,
      description: PITCHES[offer.name.includes("Confort") ? 1 : offer.name.includes("Premium") ? 2 : 0],
      validityMonths: 24,
      popular: offer.name.includes("Classique"),
      // Champs de gestion, absents de la vitrine.
      versionNumber: 1, status: "PUBLISHED", lateCancellationDeductionPercent: 50, validFrom: daysAgo(90), publishedAt: daysAgo(90), version: 1
    });
  });
  for (const site of PUBLIC_SITES) {
    Object.assign(site, { status: "ACTIVE", version: 1 });
    // Un site n'annonce que les permis qu'il propose vraiment.
    const offered = new Set(OFFERS.filter(offer => offer.siteId === site.id).map(offer => offer.licenceCategory));
    if (offered.size > 0) site.licenceCategories = ["B", "A", "C"].filter(code => offered.has(code));
  }
  return { sites: PUBLIC_SITES, offers: OFFERS };
}

const VEHICLES = [
  [1, AKWA, "LT-001-AA", "Toyota", "Yaris", "B"], [2, AKWA, "LT-204-BC", "Hyundai", "i10", "B"], [3, AKWA, "LT-330-PL", "Mercedes", "Atego", "C"],
  [4, BONAMOUSSADI, "LT-118-DA", "Toyota", "Corolla", "B"], [5, BASTOS, "CE-412-FB", "Kia", "Picanto", "B"]
];
const STAFF = [
  [PEOPLE.manager, "GERANT", AKWA], [PEOPLE.secretary, "SECRETAIRE", AKWA], [PEOPLE.instructor, "MONITEUR", AKWA, ["B"]], [PEOPLE.instructorC, "MONITEUR", AKWA, ["B", "C"]],
  [PEOPLE.managerB, "GERANT", BONAMOUSSADI], [PEOPLE.instructorB, "MONITEUR", BONAMOUSSADI, ["B"]],
  [PEOPLE.managerC, "GERANT", BASTOS], [PEOPLE.instructorBastos, "MONITEUR", BASTOS, ["B"]]
];

/**
 * Dossiers de départ. `days` : ancienneté de la soumission ; `paid` : rangs des échéances payées.
 * `taughtBy` : moniteur des séances de départ. Il n'est jamais renvoyé avec le dossier : un élève n'a pas de moniteur permanent.
 * `seen` : pièces déjà validées ; `expired` : pièce dont la date de validité est passée ; `refund` : motif d'un refus par le gérant.
 * Le n° 13 a soumis son dossier il y a 42 jours : sa deuxième échéance a 12 jours de retard.
 */
const DOSSIERS = [
  { n: 1, who: PEOPLE.student, site: AKWA, status: "ACTIVE", fileStatus: "COMPLETE", days: 18, paid: [1], taughtBy: PEOPLE.instructor },
  { n: 2, who: ["Luc", "Owona"], site: AKWA, status: "ACTIVE", fileStatus: "COMPLETE", days: 25, paid: [1, 2], taughtBy: PEOPLE.instructor },
  { n: 3, who: ["Mireille", "Djomo"], site: AKWA, status: "ACTIVE", fileStatus: "COMPLETE", days: 20, paid: [1], taughtBy: PEOPLE.instructor },
  { n: 4, who: ["Carine", "Moukoko"], site: AKWA, status: "ACTIVE", fileStatus: "COMPLETE", days: 15, paid: [1], taughtBy: PEOPLE.instructorC, category: "C" },
  { n: 13, who: ["Boris", "Tagne"], site: AKWA, status: "ACTIVE", fileStatus: "COMPLETE", days: 42, paid: [1], taughtBy: PEOPLE.instructor },
  { n: 5, who: ["Chantal", "Mbarga"], site: AKWA, status: "SUBMITTED", fileStatus: "COMPLETE", days: 4, paid: [1] },
  { n: 6, who: ["Didier", "Fokou"], site: AKWA, status: "SUBMITTED", fileStatus: "COMPLETE", days: 3, paid: [] },
  { n: 7, who: ["Fabrice", "Nlend"], site: AKWA, status: "SUBMITTED", fileStatus: "UNDER_REVIEW", days: 1, paid: [1], seen: ["MEDICAL_CERTIFICATE"] },
  { n: 8, who: ["Grâce", "Abena"], site: AKWA, status: "SUBMITTED", fileStatus: "PENDING", days: 2, paid: [] },
  { n: 9, who: ["Hervé", "Simo"], site: AKWA, status: "SUBMITTED", fileStatus: "INCOMPLETE", days: 5, paid: [], refused: "Photo floue.", expired: "MEDICAL_CERTIFICATE", reason: "Merci d’envoyer une nouvelle photo et un certificat médical en cours de validité." },
  { n: 10, who: ["Joël", "Ateba"], site: AKWA, status: "DRAFT", fileStatus: "PENDING", days: 0, paid: [], only: ["IDENTITY_DOCUMENT"] },
  { n: 11, who: ["Inès", "Kouam"], site: AKWA, status: "REFUSED", fileStatus: "REFUSED", days: 12, paid: [1], refused: "Certificat médical illisible.", refusedType: "MEDICAL_CERTIFICATE", reason: "Dossier refusé après deux relances sans réponse." },
  { n: 21, who: ["Nadège", "Tchoua"], site: BONAMOUSSADI, status: "ACTIVE", fileStatus: "COMPLETE", days: 22, paid: [1], taughtBy: PEOPLE.instructorB },
  { n: 22, who: ["Olivier", "Kana"], site: BONAMOUSSADI, status: "SUBMITTED", fileStatus: "PENDING", days: 1, paid: [1] },
  { n: 31, who: ["Pauline", "Essomba"], site: BASTOS, status: "ACTIVE", fileStatus: "COMPLETE", days: 28, paid: [1, 2], taughtBy: PEOPLE.instructorBastos }
];

/** Séances : [n, dossier, jour, début, fin, véhicule, point de rendez-vous, état]. */
const LESSONS = [
  [1, 1, -9, 15, 17, 1, "Devant l’auto-école", "COMPLETED"], [2, 1, -4, 15, 17, 1, "Carrefour Akwa", "COMPLETED"],
  [3, 2, -6, 9, 10, 1, "Devant l’auto-école", "COMPLETED"], [4, 2, -1, 9, 10, 1, "Devant l’auto-école", "ABSENT"], [5, 3, -2, 11, 12, 1, "Marché Mboppi", "ABSENT"],
  [6, 2, 0, 8, 9, 1, "Devant l’auto-école", "PLANNED"], [7, 3, 0, 10, 11, 1, "Marché Mboppi", "PLANNED"], [8, 1, 0, 14, 15, 1, "Carrefour Akwa", "PLANNED"], [9, 4, 0, 10, 12, 3, "Port de Douala", "PLANNED"],
  [10, 13, 1, 9, 11, 1, "Carrefour Akwa", "PLANNED"], [11, 1, 2, 9, 10, 1, "Carrefour Akwa", "PLANNED"], [12, 2, 3, 9, 10, 1, "Devant l’auto-école", "PLANNED"], [13, 4, 4, 14, 16, 3, "Port de Douala", "PLANNED"],
  [21, 21, -3, 8, 10, 4, "Carrefour Maetur", "COMPLETED"], [22, 21, 2, 8, 10, 4, "Carrefour Maetur", "PLANNED"],
  [31, 31, -5, 16, 18, 5, "Carrefour Bastos", "COMPLETED"], [32, 31, 1, 16, 18, 5, "Carrefour Bastos", "PLANNED"]
];

/** Contrat figé à la soumission : une modification de l'offre ne le touche plus (décision 3, RM-004). */
export function freezeContract(enrollment, quote, offer, id) {
  const [training, exam] = quote.lines;
  return { id, enrollmentId: enrollment.id, offerVersionId: quote.offerVersionId, trainingPrice: training.amount, examFee: exam.amount, totalPrice: quote.total, theoryMinutes: quote.theoryMinutes, practicalMinutes: quote.practicalMinutes, cancellationPolicy: offer.cancellationPolicy, acceptedAt: enrollment.submittedAt, amendments: [] };
}

/** Devis calculé depuis une offre. */
export function quoteFrom(offer, id, createdAt = Date.now()) {
  return {
    id, offerId: offer.id, offerVersionId: offer.offerVersionId,
    lines: [{ label: "Formation", amount: offer.trainingPrice }, { label: "Frais d’examen", amount: offer.examFee }],
    total: offer.totalPrice, theoryMinutes: offer.theoryMinutes, practicalMinutes: offer.practicalMinutes,
    installments: offer.installments, createdAt: iso(createdAt), validUntil: iso(createdAt + 3_600_000)
  };
}

/** Construit un monde neuf. Rien n'est partagé avec un autre monde. */
export function seedWorld() {
  const { sites, offers } = buildCatalogue();
  const world = {
    sites, offers, offerHistory: [], users: new Map(Object.values(PEOPLE).map(({ id, displayName }) => [id, displayName])),
    organizations: [], organizationDocuments: new Map(), roles: [], assignments: [], vehicles: [], availability: new Map(), studentAvailability: new Map(), unavailabilities: new Map(),
    documentRequirements: ["A", "B", "C", "D"].map(licenceCategory => ({ licenceCategory, documents: REQUIRED_DOCUMENTS, versionNumber: 1, effectiveFrom: daysAgo(365) })),
    quotes: new Map(), enrollments: new Map(), movements: [], lessons: [], evaluations: [], absences: new Map(),
    reviews: [], schedules: [], commissions: [], accounts: new Map(), notifications: new Map(), replay: new Map(), requests: []
  };

  // --- Organisations : celles de la vitrine sont actives ; les autres n'y paraissent pas
  const organization = (id, name, status, days, city) => ({ id, legalName: `${name} SARL`, tradeName: name, approvalNumber: `AGR-${id.slice(-4)}-FICTIF`, address: { line: "Rue fictive", city }, phone: "+237600000000", email: "contact@example.org", status, createdAt: daysAgo(days) });
  world.organizations.push(organization(uuid("a200", 1), "Auto-école Les Palmiers", "PENDING", 1, "Douala"), organization(uuid("a200", 2), "Auto-école Vision", "PENDING", 2, "Yaoundé"), organization(uuid("a200", 3), "Auto-école Ancienne", "SUSPENDED", 90, "Douala"));
  for (const site of sites) {
    if (!world.organizations.some(item => item.id === site.organizationId)) world.organizations.push(organization(site.organizationId, site.organizationName, "ACTIVE", 200, site.address.city));
  }
  world.roles.push({ id: uuid("8900", 100), userId: PEOPLE.owner.id, role: "SUPER_GERANT", organizationId: ORGANIZATION, grantedAt: daysAgo(200) }, { id: uuid("8900", 101), userId: PEOPLE.admin.id, role: "SUPER_ADMIN", grantedAt: daysAgo(400) });

  // --- Personnel et véhicules
  STAFF.forEach(([user, role, siteId, licenceCategories], index) => world.assignments.push({ id: uuid("8900", index + 1), siteId, user: { id: user.id, displayName: user.displayName }, role, ...(licenceCategories ? { licenceCategories } : {}), startedAt: daysAgo(180) }));
  for (const [n, siteId, registration, brand, model, category] of VEHICLES) world.vehicles.push({ id: uuid("8400", n), siteId, registration, brand, model, licenceCategories: [category], trackingEnabled: false, version: 1 });

  // Estelle Fouda ne travaille pas le dimanche ; les autres moniteurs n'ont pas de plage saisie.
  world.availability.set(PEOPLE.instructorC.id, [{ siteId: AKWA, slots: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"].map(day => ({ day, startsAt: "08:00", endsAt: "17:00" })) }]);

  // Brouillon d'offre du gérant.
  world.offers.push({ ...offers[0], id: uuid("b300", 1), offerVersionId: uuid("c300", 1), status: "DRAFT", publishedAt: undefined, name: "Permis B brouillon", ...pricing(100000, 25000), theoryMinutes: 1200, practicalMinutes: 1200, installments: [{ rank: 1, amount: money(125000), dueDaysAfterSubmission: 0 }], validFrom: iso(Date.now()), popular: false });

  // --- Dossiers, pièces et paiements. Le barème existe avant les paiements : il sert à calculer les commissions.
  world.schedules.push({ id: uuid("8d00", 1), versionNumber: 1, ratePercent: 5, effectiveFrom: daysAgo(100), createdAt: daysAgo(100) });
  for (const item of DOSSIERS) {
    const student = Array.isArray(item.who) ? { id: uuid("8100", 100 + item.n), displayName: item.who.join(" ") } : { id: item.who.id, displayName: item.who.displayName };
    world.users.set(student.id, student.displayName);
    const licenceCategory = item.category ?? "B";
    const offer = offers.find(entry => entry.siteId === item.site && entry.licenceCategory === licenceCategory);
    const start = Date.now() - item.days * DAY - item.n * 60_000;
    const quote = quoteFrom(offer, uuid("8500", item.n), start);
    world.quotes.set(quote.id, quote);
    const requiredDocuments = requiredFor(world, offer);
    const types = item.only ?? requiredDocuments;
    const refusedType = item.refused ? (item.refusedType ?? "PHOTO") : null;
    const enrollment = {
      id: uuid("8200", item.n), student, organizationId: ORGANIZATION, siteId: item.site, offerName: offer.name, offerVersionId: offer.offerVersionId, quoteId: quote.id, licenceCategory,
      status: item.status, fileStatus: item.fileStatus, createdAt: iso(start), ...(item.reason ? { fileDecisionReason: item.reason } : {}),
      requiredDocuments,
      documents: types.map(type => ({
        id: uuid("8600", item.n * 10 + DOCUMENT_TYPES.indexOf(type)), documentType: type, versionNumber: 1, fileName: `${type.toLowerCase()}.pdf`, uploadedAt: iso(start),
        ...(type === refusedType ? { status: "REFUSED", rejectionReason: item.refused } : { status: ["UNDER_REVIEW", "PENDING"].includes(item.fileStatus) && !item.seen?.includes(type) ? "PENDING" : "VALID" }),
        ...(type === item.expired ? { expiresAt: daysAgo(3).slice(0, 10) } : {})
      })),
      payments: [], account: null
    };
    world.enrollments.set(enrollment.id, enrollment);
    if (item.status === "DRAFT") continue;
    enrollment.submittedAt = iso(start);
    enrollment.contract = freezeContract(enrollment, quote, offer, uuid("8950", item.n));
    enrollment.account = openAccount(enrollment, quote, rank => uuid("8700", item.n * 10 + rank));
    if (item.status === "ACTIVE") {
      enrollment.activatedAt = iso(start + DAY);
      creditQuotas(world, enrollment, start + DAY);
    }
    for (const rank of item.paid) {
      const installment = enrollment.account.installments.find(entry => entry.rank === rank);
      const when = start + (rank - 1) * 10 * DAY + 3_600_000;
      const id = uuid("8800", item.n * 10 + rank);
      const payment = { id, enrollmentId: enrollment.id, installmentId: installment.id, installmentRank: rank, student, offerName: offer.name, amount: installment.amount, method: ["ORANGE_MONEY", "MTN_MOBILE_MONEY", "CARD"][(item.n + rank) % 3], status: "SUCCEEDED", providerReference: `FAKE-${String(item.n * 10 + rank).padStart(6, "0")}`, createdAt: iso(when), reconciledAt: iso(when + 60_000) };
      enrollment.payments.push({ payment, enrollment, polls: 2, plan: "SUCCEEDED" });
      applyPayment(world, enrollment, payment, when);
      tell.paymentSettled(world, enrollment, payment, when);
    }
    tell.fileSubmitted(world, enrollment, start);
    for (const document of enrollment.documents.filter(entry => entry.status === "REFUSED")) tell.documentRejected(world, enrollment, document, start + DAY / 2);
    if (item.fileStatus === "INCOMPLETE") tell.fileIncomplete(world, enrollment, start + DAY / 2);
    if (item.fileStatus === "COMPLETE") tell.fileComplete(world, enrollment, start + DAY / 2);
    if (item.status === "REFUSED") {
      for (const [index, { payment }] of enrollment.payments.entries()) openRefund(payment, item.reason, () => uuid("8e00", item.n * 10 + index + 1), start + 2 * DAY);
      tell.enrollmentRefused(world, enrollment, item.reason, start + 2 * DAY);
    }
    if (item.status === "ACTIVE") tell.enrollmentActivated(world, enrollment, start + DAY);
  }

  // --- Séances, notes et absences
  for (const [n, dossier, day, from, to, vehicleIndex, meetingPoint, status] of LESSONS) {
    const enrollment = world.enrollments.get(uuid("8200", dossier));
    const { taughtBy } = DOSSIERS.find(item => item.n === dossier);
    const vehicle = world.vehicles.find(item => item.id === uuid("8400", vehicleIndex));
    const lesson = { id: uuid("8300", n), enrollmentId: enrollment.id, siteId: enrollment.siteId, student: enrollment.student, instructor: { id: taughtBy.id, displayName: taughtBy.displayName }, vehicle: { id: vehicle.id, registration: vehicle.registration }, startsAt: iso(doualaTime(day, from)), endsAt: iso(doualaTime(day, to)), durationMinutes: (to - from) * 60, meetingPoint, status, version: 1 };
    world.lessons.push(lesson);
    if (status === "PLANNED") tell.lessonPlanned(world, lesson, Date.now() - DAY - n * 60_000);
    else if (status === "COMPLETED") debitLesson(world, lesson, Date.parse(lesson.endsAt));
  }
  const note = (n, lessonId, vehicleKnowledge, traffic, parking, observations) => {
    const lesson = world.lessons.find(item => item.id === uuid("8300", lessonId));
    const total = vehicleKnowledge + traffic + parking;
    world.evaluations.push({ enrollmentId: lesson.enrollmentId, evaluation: { id: uuid("8b00", n), lessonId: lesson.id, versionNumber: 1, vehicleKnowledge, traffic, parking, total, thresholdsMet: total >= 12, observations, evaluatedAt: lesson.endsAt } });
    tell.lessonEvaluated(world, lesson, Date.parse(lesson.endsAt));
  };
  note(1, 1, 3.5, 4, 2.5, "Bon début. Revoir les contrôles avant le départ.");
  note(2, 2, 4.5, 6, 4, "Bonne progression en circulation. Travailler le créneau.");
  note(3, 3, 4, 5, 3.5, "Conduite prudente.");
  const absence = (n, lessonId, status, reason) => {
    const lesson = world.lessons.find(item => item.id === uuid("8300", lessonId));
    const reportedAt = Date.parse(lesson.startsAt) - 7_200_000;
    const report = recordAbsence(world, lesson, { by: lesson.student, reason, at: reportedAt, id: uuid("8a00", n) });
    if (status !== "JUSTIFICATION_SUBMITTED") return;
    addJustification(world, report);
    tell.justificationSubmitted(world, report, lesson, reportedAt + 3_600_000);
  };
  absence(1, 4, "JUSTIFICATION_SUBMITTED", "Rendez-vous médical");
  absence(2, 5, "AWAITING_JUSTIFICATION", "Problème de transport");
  // Une demande à décider, qui touche une séance de Carine Moukoko ; les plages habituelles de Mireille Djomo.
  const { id, displayName } = PEOPLE.instructorC;
  const request = addInstructorAbsence(world, { id: uuid("8a10", 1), instructor: { id, displayName }, by: { id, displayName }, startsAt: doualaTime(4, 8), endsAt: doualaTime(4, 18), reason: "Rendez-vous administratif", status: "PENDING", at: Date.now() - DAY });
  tell.instructorAbsenceRequested(world, request, Date.now() - DAY);
  const mireille = world.enrollments.get(uuid("8200", 3)).student.id;
  world.studentAvailability.set(mireille, ["MONDAY", "WEDNESDAY", "SATURDAY"].map(day => ({ day, startsAt: "08:00", endsAt: "12:00" })));

  // --- Plateforme
  world.reviews.push({ id: uuid("8c00", 1), siteId: AKWA, rating: 1, comment: "Commentaire fictif signalé.", status: "REPORTED", reportReasons: ["Propos injurieux"], createdAt: daysAgo(3) });
  for (const application of world.organizations.filter(item => item.status === "PENDING")) {
    tell.applicationReceived(world, application, Date.parse(application.createdAt));
    world.organizationDocuments.set(application.id, [{ id: uuid("8f00", Number(application.id.slice(-4))), label: "Agrément ministériel", fileName: "agrement.pdf", uploadedAt: application.createdAt }]);
  }
  // Compte technique (tests seulement) : de quoi parcourir plusieurs pages.
  for (let index = 1; index <= 20; index++) notify(world, [PEOPLE.technical.id], `Notification ${index}`, "Message de test.", Date.now() - (index + 2) * DAY);
  for (let index = 21; index <= 23; index++) notify(world, [PEOPLE.technical.id], `Notification ${index}`, "Message de test.", Date.now() - index * 60_000);
  // Ce qui date de plus de deux jours est déjà lu.
  for (const item of [...world.notifications.values()].flat()) if (Date.now() - Date.parse(item.createdAt) > 2 * DAY) item.readAt = item.createdAt;
  return world;
}

// --- Vues : ce que chaque lecteur reçoit d'un même enregistrement
const pick = (item, keys) => Object.fromEntries(keys.filter(key => item[key] !== undefined).map(key => [key, item[key]]));
const SHARED_OFFER = ["id", "siteId", "name", "licenceCategory", "trainingPrice", "examFee", "totalPrice", "theoryMinutes", "practicalMinutes", "includedServices", "excludedServices", "cancellationPolicy", "refundPolicy", "installments", "validUntil"];
/** Offre vue par la vitrine, avec les pièces exigées aujourd'hui. */
export const publicOffer = world => offer => ({ ...pick(offer, [...SHARED_OFFER, "offerVersionId", "minimumAge", "photoUrl", "description", "validityMonths", "popular"]), requiredDocuments: requiredFor(world, offer) });
/** Offre vue par le gérant. */
export const managedOffer = offer => ({ ...pick(offer, [...SHARED_OFFER, "versionNumber", "status", "taxAmount", "lateCancellationDeductionPercent", "additionalDocuments", "validFrom", "capacity", "publishedAt", "version"]), versionId: offer.offerVersionId });
/** Site vu par les espaces connectés. */
export const managedSite = site => pick(site, ["id", "organizationId", "name", "address", "phone", "email", "openingHours", "licenceCategories", "status", "version"]);

/** Affectations d'un compte : celles du monde, sauf pour les comptes techniques. */
export function assignmentsOf(world, persona) {
  if (persona.assignments) return persona.assignments;
  const { id } = persona.user;
  const sites = world.assignments.filter(item => item.user.id === id && !item.revokedAt).map(item => ({ role: item.role, organizationId: world.sites.find(site => site.id === item.siteId)?.organizationId, siteId: item.siteId, ...(item.licenceCategories ? { licenceCategories: item.licenceCategories } : {}) }));
  const roles = world.roles.filter(item => item.userId === id && !item.revokedAt).map(item => ({ role: item.role, ...(item.organizationId ? { organizationId: item.organizationId } : {}) }));
  return [...(persona.student ? [{ role: "ELEVE" }] : []), ...sites, ...roles];
}
