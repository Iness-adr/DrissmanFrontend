// @vitest-environment node
// Faux backend de démonstration : interrogé en HTTP, comme le fait le frontend, dans un vrai processus.
import { spawn, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { http, passthrough } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { server } from "./mocks/server";

const AKWA = "00000000-0000-4000-9000-000000000001";
const BONAMOUSSADI = "00000000-0000-4000-9000-000000000002";
const DEMO_ORGANIZATION = "00000000-0000-4000-a000-000000000001";
const REDIRECT = "http://localhost:3000/callback";
const VERIFIER = "verifier";

// Structure lue librement : les écrans, eux, valident déjà les réponses avec le contrat.
type Json = {
  id: string; userId: string; status: string; displayName: string; totalItems: number;
  organizationId: string; offerVersionId: string; versionId: string; enrollmentId: string; providerReference: string;
  student: Json; instructor?: Json; vehicle: Json; user: Json;
  thresholdsMet: boolean; code: string; type: string; startsAt: string; endsAt: string; absenceType: string; total: number; restoredMinutes: number; resource: string; vehicleId: string;
  practice: Json; theory: Json; remainingMinutes: number; completedMinutes: number; plannedMinutes: number;
  conflicts: Json[]; alternatives: Json[]; impactedLessons: Json[]; movements: Json[];
  title: string; label: string; paymentId: string; readAt?: string; daysLate: number; installment: Json; amount: number; activeEnrollments: number; activeStudents: number; pendingFiles: number;
  grossCollected: Json; netCollected: Json; overdueAmount: Json; grossAmount: Json; netOfTaxAmount: Json; commission: Json; organizationNet: Json; transactionCount: number; transactionVolume: Json; commissions: Json;
  totalPrice: Json; trainingPrice: Json; examFee: Json; balance: Json; netDue: Json; paid: Json; refund?: Json; reason: string; versionNumber: number; fileStatus: string; fileDecisionReason: string; licenceCategory: string; submittedAt?: string;
  unsettledStudents: number; outstandingAmount: Json; requiredDocuments: string[]; missing: string[]; expired: string[]; lines: Json[]; examFeeIncluded?: boolean;
  sites: Json[]; items: Json[]; documents: Json[]; installments: Json[]; assignments: Json[];
};
type Reply = { status: number; body: Json; etag: string };
type Client = (path: string, init?: { method?: string; body?: unknown; etag?: string }) => Promise<Reply>;

let kernel: ChildProcess;
let base = "";
let nextPort = 18_000 + (process.pid % 1000) * 10;

async function start(mode?: "isolated") {
  const port = nextPort++;
  base = `http://127.0.0.1:${port}`;
  kernel = spawn(process.execPath, ["scripts/fake-kernel.mjs"], { env: { ...process.env, FAKE_KERNEL_PORT: String(port), FAKE_DEMO_MODE: mode ?? "" } });
  await new Promise((resolve, reject) => {
    kernel.stdout!.once("data", resolve);
    kernel.stderr!.once("data", chunk => reject(new Error(String(chunk))));
  });
}

async function signIn(persona: string, world?: string): Promise<Client> {
  const query = new URLSearchParams({ redirect_uri: REDIRECT, state: "s", persona, code_challenge: createHash("sha256").update(VERIFIER).digest("base64url") });
  const granted = await fetch(`${base}/authorize?${query}`, { redirect: "manual", headers: world ? { cookie: `fake_world=${world}` } : {} });
  const code = new URL(granted.headers.get("location")!).searchParams.get("code");
  const { accessToken } = (await (await fetch(`${base}/token`, { method: "POST", body: JSON.stringify({ code, codeVerifier: VERIFIER, redirectUri: REDIRECT }) })).json()) as { accessToken: string };
  return async (path, { method = "GET", body, etag } = {}) => {
    const response = await fetch(`${base}/api/v1${path}`, { method, headers: { Authorization: `Bearer ${accessToken}`, "Idempotency-Key": crypto.randomUUID(), ...(etag ? { "If-Match": etag } : {}) }, ...(body === undefined ? {} : { body: body instanceof FormData ? body : JSON.stringify(body) }) });
    const text = await response.text();
    return { status: response.status, body: (response.headers.get("content-type")?.includes("json") ? JSON.parse(text) : null) as Json, etag: response.headers.get("etag") ?? "" };
  };
}

const read = async (client: Client, path: string) => (await client(path)).body;
const publicRead = async (path: string) => (await (await fetch(`${base}/api/v1/public${path}`)).json()) as Json;
const names = (page: Json) => page.items.map(item => item.student.displayName);

beforeEach(() => server.use(http.all("http://127.0.0.1:*/*", () => passthrough())));
afterEach(() => void kernel.kill());

/** Dossier déposé et soumis par le nouvel élève sur le site d'Akwa. */
async function submitDossier(student: Client) {
  const offer = (await publicRead(`/sites/${AKWA}/offers`)).items[0]!;
  const quote = await read((path, init) => student(path, { ...init, method: "POST", body: { offerId: offer.id } }), "/quotes");
  const enrollment = (await student("/enrollments", { method: "POST", body: { quoteId: quote.id } })).body;
  for (const type of ["IDENTITY_DOCUMENT", "MEDICAL_CERTIFICATE", "PHOTO"]) {
    const form = new FormData();
    form.append("documentType", type);
    form.append("file", new Blob(["%PDF-1.1"]), "piece.pdf");
    expect((await student(`/enrollments/${enrollment.id}/documents`, { method: "POST", body: form })).status).toBe(201);
  }
  expect((await student(`/enrollments/${enrollment.id}/submission`, { method: "POST", body: { termsAccepted: true, termsVersion: enrollment.offerVersionId } })).status).toBe(200);
  return enrollment.id;
}

describe("données communes à tous les profils", () => {
  it("chaque profil est une personne distincte, rattachée à la même auto-école que la vitrine", async () => {
    await start();
    const contexts: Json[] = [];
    for (const persona of ["eleve", "nouvel-eleve", "moniteur", "secretaire", "gerant", "super-gerant", "admin"]) contexts.push(await read(await signIn(persona), "/me/context"));
    expect(new Set(contexts.map(context => context.userId)).size).toBe(7);
    for (const context of contexts.slice(2, 5)) expect(context.assignments).toEqual([expect.objectContaining({ organizationId: DEMO_ORGANIZATION, siteId: AKWA })]);
    expect((await publicRead(`/sites/${AKWA}`)).organizationId).toBe(DEMO_ORGANIZATION);
  });

  it("un dossier soumis est traité par la secrétaire, et l'élève voit la décision", async () => {
    await start();
    const [student, secretary, manager] = [await signIn("nouvel-eleve"), await signIn("secretaire"), await signIn("gerant")];
    const id = await submitDossier(student);
    expect(names(await read(secretary, `/sites/${AKWA}/enrollments?size=50`))).toContain("Junior Mballa");
    expect(names(await read(manager, `/sites/${AKWA}/enrollments?size=50`))).toContain("Junior Mballa");

    const documents = (await read(secretary, `/enrollments/${id}/documents`)).documents;
    await secretary(`/enrollment-documents/${documents[2]!.id}/decisions`, { method: "POST", body: { decision: "REJECT", reason: "Photo floue" } });
    expect((await read(student, `/enrollments/${id}/documents`)).documents).toContainEqual(expect.objectContaining({ documentType: "PHOTO", status: "REFUSED", rejectionReason: "Photo floue" }));

    // La nouvelle version revient en vérification.
    const form = new FormData();
    form.append("documentType", "PHOTO");
    form.append("file", new Blob(["%PDF-1.1"]), "nette.pdf");
    await student(`/enrollments/${id}/documents`, { method: "POST", body: form });
    expect((await read(secretary, `/enrollments/${id}/documents`)).documents).toContainEqual(expect.objectContaining({ documentType: "PHOTO", status: "PENDING", versionNumber: 2 }));
  });

  it("un paiement de l'élève apparaît chez le gérant, avec la même référence", async () => {
    await start();
    const [student, manager] = [await signIn("nouvel-eleve"), await signIn("gerant")];
    const id = await submitDossier(student);
    const account = await read(student, `/enrollments/${id}/account`);
    const { body: payment } = await student(`/enrollments/${id}/payments`, { method: "POST", body: { installmentId: account.installments[0]!.id, method: "ORANGE_MONEY", phone: "237 612345678" } });
    await student(`/payments/${payment.id}`);
    expect((await read(student, `/payments/${payment.id}`)).status).toBe("SUCCEEDED");
    expect((await read(manager, `/sites/${AKWA}/payments?size=50`)).items).toContainEqual(expect.objectContaining({ enrollmentId: id, providerReference: payment.providerReference, status: "SUCCEEDED" }));
  });

  it("une offre publiée par le gérant devient visible dans la vitrine", async () => {
    await start();
    const manager = await signIn("gerant");
    const draft = (await read(manager, `/sites/${AKWA}/offers?status=DRAFT`)).items[0]!;
    const listed = async () => (await publicRead(`/sites/${AKWA}/offers`)).items.map(offer => offer.id);
    expect(await listed()).not.toContain(draft.id);
    await manager(`/offers/${draft.id}/publication`, { method: "POST" });
    expect(await listed()).toContain(draft.id);
  });

  it("aucune relation des données de départ ne pointe dans le vide", async () => {
    await start();
    const [manager, owner] = [await signIn("gerant"), await signIn("super-gerant")];
    const offers = new Set((await read(manager, `/sites/${AKWA}/offers?size=50`)).items.map(offer => offer.versionId));
    const vehicles = new Set((await read(manager, `/sites/${AKWA}/vehicles?size=50`)).items.map(vehicle => vehicle.id));
    const staff = new Set((await read(manager, `/sites/${AKWA}/assignments?size=50`)).items.map(assignment => assignment.user.id));
    const enrollments = (await read(manager, `/sites/${AKWA}/enrollments?size=50`)).items;
    const known = new Set(enrollments.map(enrollment => enrollment.id));
    for (const enrollment of enrollments) {
      expect(offers).toContain(enrollment.offerVersionId);
      // Aucun moniteur permanent (décision 4).
      expect(enrollment).not.toHaveProperty("instructor");
    }
    const [from, to] = [-30, 30].map(days => new Date(Date.now() + days * 86_400_000).toISOString());
    const lessons = (await read(manager, `/sites/${AKWA}/lessons?from=${from}&to=${to}&size=100`)).items;
    expect(lessons.length).toBeGreaterThan(0);
    for (const lesson of lessons) {
      expect(known).toContain(lesson.enrollmentId);
      expect(vehicles).toContain(lesson.vehicle.id);
      expect(staff).toContain(lesson.instructor?.id);
    }
    for (const payment of (await read(manager, `/sites/${AKWA}/payments?size=50`)).items) expect(known).toContain(payment.enrollmentId);
    expect((await read(owner, `/organizations/${DEMO_ORGANIZATION}/sites?size=50`)).items.map(site => site.id)).toContain(AKWA);
  });
});

describe("mondes", () => {
  it("en démonstration, une nouvelle connexion retrouve les données", async () => {
    await start();
    await submitDossier(await signIn("nouvel-eleve"));
    expect((await read(await signIn("nouvel-eleve"), "/me/enrollments")).totalItems).toBe(1);
  });

  it("en mode isolé, deux connexions ne partagent rien, sauf si elles nomment le même monde", async () => {
    await start("isolated");
    await submitDossier(await signIn("nouvel-eleve"));
    expect((await read(await signIn("nouvel-eleve"), "/me/enrollments")).totalItems).toBe(0);

    await submitDossier(await signIn("nouvel-eleve", "monde-a"));
    expect(names(await read(await signIn("secretaire", "monde-a"), `/sites/${AKWA}/enrollments?size=50`))).toContain("Junior Mballa");
    expect(names(await read(await signIn("secretaire", "monde-b"), `/sites/${AKWA}/enrollments?size=50`))).not.toContain("Junior Mballa");
  });

  it("les comptes techniques ne sont proposés que dans les tests", async () => {
    const page = async () => (await fetch(`${base}/authorize?redirect_uri=${encodeURIComponent(REDIRECT)}`)).text();
    await start();
    expect(await page()).not.toContain("Gérant (deux sites)");
    kernel.kill();
    await start("isolated");
    expect(await page()).toContain("Gérant (deux sites)");
    // Profil supprimé : un gérant n'est pas moniteur (arbitrage 1).
    expect(await page()).not.toContain("Gérant et moniteur");
  });
});

const PEOPLE = { paul: "00000000-0000-4000-8100-000000000007", estelle: "00000000-0000-4000-8100-000000000008" };
const CAR = "00000000-0000-4000-8400-000000000001";
const OTHER_CAR = "00000000-0000-4000-8400-000000000002";
const TRUCK = "00000000-0000-4000-8400-000000000003";
const dossier = (n: number) => `00000000-0000-4000-8200-${String(n).padStart(12, "0")}`;
const [AWA, LUC, CARINE, CHANTAL, NADEGE] = [dossier(1), dossier(2), dossier(4), dossier(5), dossier(21)];
/** Séances de départ de Luc et d'Awa aujourd'hui. */
const [LUC_TODAY, AWA_TODAY] = ["00000000-0000-4000-8300-000000000006", "00000000-0000-4000-8300-000000000008"];

/** Instant à Douala (UTC+1), dans `days` jours. Les données de départ ne vont pas au-delà de 4 jours. */
function at(days: number, time: string) {
  const day = new Date(Date.now() + 3_600_000 + days * 86_400_000).toISOString().slice(0, 10);
  return new Date(Date.parse(`${day}T${time}:00Z`) - 3_600_000).toISOString();
}

/** Dans six jours, ou sept si ce jour est un dimanche : le dimanche n'est jamais proposé (P-02). */
const SOON = new Date(at(6, "12:00")).getUTCDay() === 0 ? 7 : 6;
/** Prochain dimanche, entre 5 et 11 jours : au-delà des données de départ. */
const SUNDAY = [5, 6, 7, 8, 9, 10, 11].find(day => new Date(at(day, "12:00")).getUTCDay() === 0)!;
const dayName = (days: number) => ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][new Date(at(days, "12:00")).getUTCDay()]!;
const pdf = () => {
  const form = new FormData();
  form.append("file", new Blob(["%PDF-1.1"]), "certificat.pdf");
  return form;
};

type Booking = { enrollmentId?: string; instructorId?: string; vehicleId?: string; day?: number; from: string; to: string };
const plan = (manager: Client, { enrollmentId = AWA, instructorId = PEOPLE.paul, vehicleId = CAR, day = SOON, from, to }: Booking) =>
  manager(`/sites/${AKWA}/lessons`, { method: "POST", body: { enrollmentId, instructorId, vehicleId, startsAt: at(day, from), endsAt: at(day, to), meetingPoint: "Carrefour Akwa" } });
const myLessons = async (client: Client) => (await read(client, "/me/lessons?size=100")).items;
const practice = async (client: Client, enrollmentId = AWA) => (await read(client, `/enrollments/${enrollmentId}/quotas`)).practice;

describe("permissions", () => {
  it("un rôle que le contrat n'autorise pas reçoit 403, pour chaque opération", async () => {
    await start();
    const contract = parse(readFileSync("docs/api/drissman-openapi.maquette.yaml", "utf8"), { maxAliasCount: -1 }) as { paths: Record<string, Record<string, { operationId?: string; "x-actors"?: string[] }>> };
    const roles = { eleve: "ELEVE", moniteur: "MONITEUR", secretaire: "SECRETAIRE", gerant: "GERANT", "super-gerant": "SUPER_GERANT", admin: "SUPER_ADMIN" };
    let checked = 0;
    for (const [persona, role] of Object.entries(roles)) {
      const client = await signIn(persona);
      for (const [path, operations] of Object.entries(contract.paths)) {
        for (const [method, { operationId, "x-actors": actors = [] }] of Object.entries(operations)) {
          if (!operationId || actors.includes(role) || actors.includes("TOUT_UTILISATEUR_CONNECTE") || path.includes("/public/")) continue;
          const { status } = await client(path.replace("/api/v1", "").replace(/\{[^}]+\}/g, dossier(1)), { method: method.toUpperCase() });
          expect(`${role} ${method} ${path} ${status}`).toBe(`${role} ${method} ${path} 403`);
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
  });

  it("un gérant et une secrétaire n'atteignent pas un autre site", async () => {
    await start("isolated");
    const [other, secretary] = [await signIn("autre-gerant", "m"), await signIn("secretaire", "m")];
    expect((await other(`/sites/${AKWA}/enrollments`)).status).toBe(404);
    expect((await other(`/enrollments/${AWA}`)).status).toBe(404);
    expect((await other(`/vehicles/${CAR}`)).status).toBe(404);
    expect((await secretary(`/enrollments/${NADEGE}`)).status).toBe(404);
    expect((await other(`/enrollments/${NADEGE}`)).status).toBe(200);
  });

  it("un élève ne lit pas le dossier d'un autre ; un moniteur, seulement ses séances", async () => {
    await start("isolated");
    const [student, other] = [await signIn("eleve", "m"), await signIn("autre-moniteur", "m")];
    expect((await student(`/enrollments/${LUC}`)).status).toBe(404);
    expect((await student(`/lessons/${LUC_TODAY}`)).status).toBe(404);
    expect((await other(`/lessons/${AWA_TODAY}`)).status).toBe(404);
    expect((await other(`/lessons/${AWA_TODAY}/start`, { method: "POST", body: {} })).status).toBe(404);
    expect((await other(`/enrollments/${AWA}/quotas`)).status).toBe(404);
  });

  it("une affectation révoquée retire les droits", async () => {
    await start();
    const [owner, instructor] = [await signIn("super-gerant"), await signIn("moniteur")];
    const assignment = (await read(owner, `/sites/${AKWA}/assignments?role=MONITEUR`)).items.find(item => item.user.id === PEOPLE.paul)!;
    expect((await owner(`/assignments/${assignment.id}/revocation`, { method: "POST" })).status).toBe(204);
    expect((await read(instructor, "/me/context")).assignments).toEqual([]);
    expect((await instructor("/me/lessons")).status).toBe(403);
  });
});

describe("responsabilités du lot 3", () => {
  const vehicle = { registration: "LT-900-ZZ", brand: "Toyota", model: "Yaris", licenceCategories: ["B"] };

  it("le gérant n'affecte plus le personnel et n'ajoute ni ne modifie un véhicule ; le super-gérant, si", async () => {
    await start();
    const [manager, owner] = [await signIn("gerant"), await signIn("super-gerant")];
    const etag = (await manager(`/vehicles/${CAR}`)).etag;
    const newcomer = { userId: crypto.randomUUID(), role: "SECRETAIRE" };
    const attempts = (client: Client) => [
      client(`/sites/${AKWA}/assignments`, { method: "POST", body: newcomer }),
      client(`/sites/${AKWA}/vehicles`, { method: "POST", body: vehicle }),
      client(`/vehicles/${CAR}`, { method: "PUT", etag, body: { ...vehicle, registration: "LT-001-AB" } })
    ];
    expect((await Promise.all(attempts(manager))).map(reply => reply.status)).toEqual([403, 403, 403]);
    expect((await Promise.all(attempts(owner))).map(reply => reply.status)).toEqual([201, 201, 200]);
    // La disponibilité reste au gérant, et à lui seul (P-15 sans réponse).
    const off = { method: "POST", body: { startsAt: at(SOON, "08:00"), endsAt: at(SOON, "18:00"), reason: "Vidange" } };
    expect((await owner(`/vehicles/${CAR}/unavailabilities`, off)).status).toBe(403);
    expect((await manager(`/vehicles/${CAR}/unavailabilities`, off)).status).toBe(201);
  });

  it("affecter un moniteur permanent n'existe plus", async () => {
    await start();
    expect((await (await signIn("gerant"))(`/enrollments/${AWA}/instructor`, { method: "PUT", body: { instructorId: PEOPLE.paul } })).status).toBe(404);
  });

  it("un moniteur n'a qu'un site : il faut le révoquer avant de l'affecter ailleurs", async () => {
    await start();
    const [owner, instructor] = [await signIn("super-gerant"), await signIn("moniteur")];
    const move = () => owner(`/sites/${BONAMOUSSADI}/assignments`, { method: "POST", body: { userId: PEOPLE.paul, role: "MONITEUR", licenceCategories: ["B"] } });
    expect(await move()).toEqual(expect.objectContaining({ status: 409, body: expect.objectContaining({ code: "INSTRUCTOR_ALREADY_ASSIGNED" }) }));
    const current = (await read(owner, `/sites/${AKWA}/assignments?role=MONITEUR`)).items.find(item => item.user.id === PEOPLE.paul)!;
    await owner(`/assignments/${current.id}/revocation`, { method: "POST" });
    expect((await move()).status).toBe(201);
    expect((await read(instructor, "/me/context")).assignments).toEqual([expect.objectContaining({ role: "MONITEUR", siteId: BONAMOUSSADI })]);
  });

  it("les élèves d'un moniteur viennent de toutes ses séances, et d'elles seules", async () => {
    await start("isolated");
    const [manager, paul, estelle] = [await signIn("gerant", "m"), await signIn("moniteur", "m"), await signIn("autre-moniteur", "m")];
    expect(names(await read(paul, "/me/students"))).toEqual(["Awa Ndongo", "Boris Tagne", "Luc Owona", "Mireille Djomo"]);
    expect(names(await read(estelle, "/me/students"))).toEqual(["Carine Moukoko"]);
    expect((await estelle(`/enrollments/${LUC}/quotas`)).status).toBe(404);
    // Au-delà des 31 jours de l'ancienne liste.
    expect((await plan(manager, { enrollmentId: LUC, instructorId: PEOPLE.estelle, vehicleId: OTHER_CAR, day: 45, from: "09:00", to: "10:00" })).status).toBe(201);
    expect((await read(estelle, "/me/students")).items).toContainEqual(expect.objectContaining({ enrollmentId: LUC, nextLessonAt: at(45, "09:00") }));
    expect((await estelle(`/enrollments/${LUC}/quotas`)).status).toBe(200);
  });

  it("la flotte du réseau réunit tous les sites ; un gérant n'y a pas accès", async () => {
    await start();
    const [manager, owner] = [await signIn("gerant"), await signIn("super-gerant")];
    const fleet = async () => (await read(owner, `/organizations/${DEMO_ORGANIZATION}/vehicles?size=50`)) as unknown as { items: { registration: string; siteId: string }[] };
    expect(new Set((await fleet()).items.map(item => item.siteId)).size).toBe(3);
    await owner(`/sites/${BONAMOUSSADI}/vehicles`, { method: "POST", body: vehicle });
    expect((await fleet()).items).toContainEqual(expect.objectContaining({ registration: "LT-900-ZZ", siteId: BONAMOUSSADI }));
    expect((await owner(`/sites/${AKWA}/vehicles`, { method: "POST", body: vehicle })).body.code).toBe("REGISTRATION_ALREADY_EXISTS");
    expect((await manager(`/organizations/${DEMO_ORGANIZATION}/vehicles`)).status).toBe(403);
  });

  it("les indisponibilités d'un véhicule sont listées avec les séances touchées, puis annulables", async () => {
    await start("isolated");
    const [manager, other, owner] = [await signIn("gerant", "m"), await signIn("autre-gerant", "m"), await signIn("super-gerant", "m")];
    const { body: lesson } = await plan(manager, { day: 6, from: "09:00", to: "10:00" });
    const declare = (day: number) => manager(`/vehicles/${CAR}/unavailabilities`, { method: "POST", body: { startsAt: at(day, "08:00"), endsAt: at(day, "18:00"), reason: `Jour ${day}` } });
    const { body: late } = await declare(8);
    await declare(6);
    await declare(-3);
    const list = async (client: Client, query = "") => (await read(client, `/vehicles/${CAR}/unavailabilities${query}`)).items;
    const upcoming = await list(manager, `?from=${new Date().toISOString()}`);
    expect(upcoming.map(item => (item as unknown as { reason: string }).reason)).toEqual(["Jour 6", "Jour 8"]);
    expect(upcoming[0]!.impactedLessons.map(item => item.id)).toEqual([lesson.id]);
    expect(await list(owner)).toHaveLength(3);
    expect((await other(`/vehicles/${CAR}/unavailabilities`)).status).toBe(404);
    expect((await other(`/unavailabilities/${late.id}`, { method: "DELETE" })).status).toBe(404);
    expect((await manager(`/unavailabilities/${late.id}`, { method: "DELETE" })).status).toBe(204);
    expect(await list(manager)).toHaveLength(2);
  });

  it("modifier un véhicule ne change pas son historique", async () => {
    await start();
    const [manager, owner] = [await signIn("gerant"), await signIn("super-gerant")];
    const history = async () => (await read(manager, `/sites/${AKWA}/lessons?from=${at(-30, "00:00")}&to=${at(0, "00:00")}&vehicleId=${CAR}&size=100`)).items;
    const before = await history();
    expect(before.length).toBeGreaterThan(0);
    const { etag } = await owner(`/vehicles/${CAR}`);
    expect((await owner(`/vehicles/${CAR}`, { method: "PUT", etag, body: vehicle })).status).toBe(200);
    expect(await history()).toEqual(before);
    // Une version dépassée est refusée.
    expect((await owner(`/vehicles/${CAR}`, { method: "PUT", etag, body: vehicle })).status).toBe(412);
  });

  it("la fiche du site modifiée par le gérant est celle de la vitrine, et un autre gérant ne la touche pas", async () => {
    await start();
    const [manager, secretary] = [await signIn("gerant"), await signIn("secretaire")];
    const { etag } = await manager(`/sites/${AKWA}`);
    const change = { phone: "+237611111111", openingHours: [{ day: "SATURDAY", opensAt: "09:00", closesAt: "13:00" }] };
    const patch = (client: Client, path: string, body: unknown, tag = etag) => client(path, { method: "PATCH", etag: tag, body });
    expect((await patch(secretary, `/sites/${AKWA}`, change)).status).toBe(403);
    expect((await patch(manager, `/sites/${BONAMOUSSADI}`, change)).status).toBe(404);
    expect((await patch(manager, `/sites/${AKWA}`, { openingHours: [{ day: "MONDAY", opensAt: "18:00", closesAt: "08:00" }] })).status).toBe(400);
    expect((await patch(manager, `/sites/${AKWA}`, change)).status).toBe(200);
    expect((await patch(manager, `/sites/${AKWA}`, change)).status).toBe(412);
    expect(await publicRead(`/sites/${AKWA}`)).toEqual(expect.objectContaining(change));
  });
});

describe("planning", () => {
  it("une séance créée par le gérant est la même chez le moniteur affecté et chez l'élève, et nulle part ailleurs", async () => {
    await start("isolated");
    const [manager, instructor, student, otherInstructor] = [await signIn("gerant", "m"), await signIn("moniteur", "m"), await signIn("eleve", "m"), await signIn("autre-moniteur", "m")];
    const { status, body: lesson } = await plan(manager, { from: "09:00", to: "10:00" });
    expect(status).toBe(201);
    for (const client of [instructor, student]) expect(await myLessons(client)).toContainEqual(lesson);
    expect((await myLessons(otherInstructor)).map(item => item.id)).not.toContain(lesson.id);

    // Déplacée et confiée à un autre moniteur : elle change de planning.
    const { etag } = await manager(`/lessons/${lesson.id}`);
    const moved = await manager(`/lessons/${lesson.id}/rescheduling`, { method: "POST", etag, body: { instructorId: PEOPLE.estelle, vehicleId: OTHER_CAR, startsAt: at(SOON, "14:00"), endsAt: at(SOON, "15:30"), reason: "Demande de l'élève" } });
    expect(moved.status).toBe(200);
    expect((await myLessons(instructor)).map(item => item.id)).not.toContain(lesson.id);
    for (const client of [otherInstructor, student]) expect(await myLessons(client)).toContainEqual(expect.objectContaining({ id: lesson.id, startsAt: at(SOON, "14:00"), durationMinutes: 90 }));

    await manager(`/lessons/${lesson.id}/cancellation`, { method: "POST", etag: moved.body ? '"2"' : "", body: { reason: "Pluie", origin: "SCHOOL" } });
    for (const client of [otherInstructor, student]) expect(await myLessons(client)).toContainEqual(expect.objectContaining({ id: lesson.id, status: "CANCELLED" }));
  });

  it.each([
    ["moniteur déjà en séance", { enrollmentId: LUC, vehicleId: OTHER_CAR, from: "09:00", to: "10:00" }, ["INSTRUCTOR"]],
    ["véhicule déjà réservé", { enrollmentId: LUC, instructorId: PEOPLE.estelle, from: "09:00", to: "10:00" }, ["VEHICLE"]],
    ["élève déjà en séance", { instructorId: PEOPLE.estelle, vehicleId: OTHER_CAR, from: "09:00", to: "10:00" }, ["STUDENT"]],
    ["durées différentes, chevauchement partiel", { enrollmentId: LUC, vehicleId: OTHER_CAR, from: "08:15", to: "09:15" }, ["INSTRUCTOR"]],
    ["séance plus longue qui englobe l'autre", { from: "08:00", to: "11:00" }, ["STUDENT", "INSTRUCTOR", "VEHICLE"]]
  ])("conflit : %s", async (_, booking, resources) => {
    await start();
    const manager = await signIn("gerant");
    await plan(manager, { from: "09:00", to: "10:00" });
    const { status, body } = await plan(manager, booking);
    expect([status, body.code]).toEqual([409, "SCHEDULE_CONFLICT"]);
    expect(body.conflicts.map(conflict => conflict.resource)).toEqual(resources);
    // Le créneau proposé est réellement libre.
    const slot = body.alternatives[0]!;
    const accepted = await manager(`/sites/${AKWA}/lessons`, { method: "POST", body: { enrollmentId: AWA, ...booking, from: undefined, to: undefined, instructorId: slot.instructor!.id, vehicleId: slot.vehicleId, startsAt: slot.startsAt, endsAt: slot.endsAt, meetingPoint: "Akwa" } });
    expect(accepted.status).toBe(201);
  });

  it("un véhicule en maintenance bloque la planification, signale les séances touchées, puis se libère", async () => {
    await start();
    const manager = await signIn("gerant");
    const { body: lesson } = await plan(manager, { from: "09:00", to: "10:00" });
    const { body: off } = await manager(`/vehicles/${CAR}/unavailabilities`, { method: "POST", body: { startsAt: at(SOON, "08:00"), endsAt: at(SOON, "18:00"), reason: "Vidange" } });
    expect(off.impactedLessons.map(item => item.id)).toEqual([lesson.id]);
    const refused = await plan(manager, { enrollmentId: LUC, from: "15:00", to: "16:00" });
    expect(refused.body.conflicts).toEqual([expect.objectContaining({ resource: "VEHICLE", startsAt: at(SOON, "08:00"), endsAt: at(SOON, "18:00") })]);
    const search = await read(manager, `/sites/${AKWA}/available-slots?enrollmentId=${LUC}&from=${at(SOON, "00:00")}&to=${at(SOON, "23:59")}&durationMinutes=60`) as unknown as Json[];
    expect(search.length).toBeGreaterThan(0);
    expect(search.map(slot => slot.vehicleId)).not.toContain(CAR);
    expect((await manager(`/unavailabilities/${off.id}`, { method: "DELETE" })).status).toBe(204);
    expect((await plan(manager, { enrollmentId: LUC, from: "15:00", to: "16:00" })).status).toBe(201);
  });

  it("un moniteur absent bloque la planification", async () => {
    await start();
    const manager = await signIn("gerant");
    await manager(`/instructors/${PEOPLE.paul}/unavailabilities`, { method: "POST", body: { startsAt: at(SOON, "08:00"), endsAt: at(SOON, "12:00"), reason: "Congé" } });
    expect((await plan(manager, { from: "09:00", to: "10:00" })).body.conflicts.map(conflict => conflict.resource)).toEqual(["INSTRUCTOR"]);
  });

  it("hors des plages du moniteur : jamais proposé, mais accepté en saisie du gérant", async () => {
    await start();
    const [manager, instructor] = [await signIn("gerant"), await signIn("moniteur")];
    await instructor(`/instructors/${PEOPLE.paul}/availability`, { method: "PUT", body: { siteId: AKWA, slots: [] } });
    const search = await read(manager, `/sites/${AKWA}/available-slots?enrollmentId=${AWA}&from=${at(SOON, "00:00")}&to=${at(SOON + 2, "23:59")}&durationMinutes=60&instructorId=${PEOPLE.paul}`) as unknown as Json[];
    expect(search).toEqual([]);
    expect((await plan(manager, { from: "09:00", to: "10:00" })).status).toBe(201);
  });

  it("deux séances qui se suivent sont acceptées ; de deux demandes simultanées, une seule passe", async () => {
    await start();
    const manager = await signIn("gerant");
    expect((await plan(manager, { from: "09:00", to: "10:00" })).status).toBe(201);
    expect((await plan(manager, { from: "10:00", to: "11:00" })).status).toBe(201);
    const race = await Promise.all([plan(manager, { from: "15:00", to: "16:00" }), plan(manager, { enrollmentId: LUC, from: "15:00", to: "16:00" })]);
    expect(race.map(reply => reply.status).sort()).toEqual([201, 409]);
  });

  it.each([
    ["ENROLLMENT_NOT_ACTIVE", { enrollmentId: CHANTAL }],
    ["INSTRUCTOR_NOT_QUALIFIED", { enrollmentId: CARINE, vehicleId: TRUCK }],
    ["VEHICLE_NOT_COMPATIBLE", { vehicleId: TRUCK }],
    ["INSUFFICIENT_QUOTA", { from: "00:30", to: "23:30" }]
  ])("refus %s", async (code, booking) => {
    await start();
    const { status, body } = await plan(await signIn("gerant"), { from: "09:00", to: "10:00", ...booking });
    expect([status, body.code]).toEqual([422, code]);
  });
});

describe("séances, quotas et notes", () => {
  it("la séance terminée réduit les heures une seule fois, et l'élève lit les notes du moniteur", async () => {
    await start();
    const [instructor, student] = [await signIn("moniteur"), await signIn("eleve")];
    const before = await practice(student);
    const send = (action: string, body: unknown = { occurredAt: at(0, "14:00") }) => instructor(`/lessons/${AWA_TODAY}/${action}`, { method: "POST", body });
    const notes = { vehicleKnowledge: 4, traffic: 7, parking: 5, observations: "Très bien." };
    expect((await send("evaluation", notes)).body.code).toBe("LESSON_NOT_STARTED");
    expect((await send("completion")).body.code).toBe("INVALID_STATUS_TRANSITION");
    expect((await send("start")).body.status).toBe("IN_PROGRESS");
    expect((await send("evaluation", { ...notes, vehicleKnowledge: 6.5 })).status).toBe(400);
    expect((await send("evaluation", { ...notes, parking: 7 })).status).toBe(400);
    // Les notes se saisissent pendant la séance.
    expect((await send("evaluation", notes)).status).toBe(201);
    expect((await send("completion")).body.status).toBe("COMPLETED");
    expect((await send("completion")).status).toBe(409);

    // L'heure était déjà réservée : elle passe de « planifiée » à « effectuée ».
    const after = await practice(student);
    expect([after.plannedMinutes, after.completedMinutes, after.remainingMinutes]).toEqual([before.plannedMinutes - 60, before.completedMinutes + 60, before.remainingMinutes]);
    expect((await send("evaluation", notes)).body.code).toBe("EVALUATION_ALREADY_EXISTS");
    expect((await read(student, `/enrollments/${AWA}/evaluations`)).items[0]).toEqual(expect.objectContaining({ lessonId: AWA_TODAY, total: 16, observations: "Très bien." }));
    expect(await myLessons(student)).toContainEqual(expect.objectContaining({ id: AWA_TODAY, status: "COMPLETED" }));
  });

  it("la pratique est validée sur le total seul, même avec un axe faible", async () => {
    await start();
    const instructor = await signIn("moniteur");
    await instructor(`/lessons/${AWA_TODAY}/start`, { method: "POST", body: { occurredAt: at(0, "14:00") } });
    const { body } = await instructor(`/lessons/${AWA_TODAY}/evaluation`, { method: "POST", body: { vehicleKnowledge: 1, traffic: 6, parking: 5 } });
    expect([body.total, body.thresholdsMet]).toEqual([12, true]);
  });

  it("les heures de conduite ne touchent pas les heures de code", async () => {
    await start();
    const { theory, movements } = await read(await signIn("eleve"), `/enrollments/${AWA}/quotas`);
    expect(theory).toEqual({ purchasedMinutes: 1800, plannedMinutes: 0, completedMinutes: 0, cancelledMinutes: 0, remainingMinutes: 1800 });
    expect(movements.map(item => item.type)).toEqual(["CREDIT", "CREDIT", "DEBIT", "DEBIT"]);
  });

  it("absence constatée par le moniteur : heures entièrement décomptées, constat visible du gérant", async () => {
    await start();
    const [instructor, student, manager] = [await signIn("moniteur"), await signIn("eleve"), await signIn("gerant")];
    const before = await practice(student);
    expect((await instructor(`/lessons/${AWA_TODAY}/no-show`, { method: "POST", body: { occurredAt: at(0, "14:15") } })).body.absenceType).toBe("NO_SHOW");
    expect((await practice(student)).remainingMinutes).toBe(before.remainingMinutes); // réservée, puis décomptée
    expect((await practice(student)).plannedMinutes).toBe(before.plannedMinutes - 60);
    expect((await read(manager, `/sites/${AKWA}/absence-reports`)).items).toContainEqual(expect.objectContaining({ lessonId: AWA_TODAY, type: "NO_SHOW" }));
  });
});

describe("absences et disponibilités", () => {
  /** Séance d'une heure pour Awa, dans `hours` heures. L'offre retient 50 % en cas d'absence. */
  async function bookIn(manager: Client, hours: number) {
    const start = Date.now() + hours * 3_600_000 + 60_000;
    const reply = await manager(`/sites/${AKWA}/lessons`, { method: "POST", body: { enrollmentId: AWA, instructorId: PEOPLE.estelle, vehicleId: OTHER_CAR, startsAt: new Date(start).toISOString(), endsAt: new Date(start + 3_600_000).toISOString() } });
    expect(reply.status).toBe(201);
    return reply.body;
  }
  const report = async (student: Client, lessonId: string) => (await student(`/lessons/${lessonId}/absence-reports`, { method: "POST", body: { reason: "Rendez-vous à l’hôpital" } })).body;
  const giveBack = (client: Client, id: string, reason = "Panne de taxi vérifiée") => client(`/absence-reports/${id}/restitution`, { method: "POST", body: { reason } });

  it("prévenir 24 h avant : la retenue de l'offre s'applique, puis le justificatif rend les heures sans décision", async () => {
    await start("isolated");
    const [manager, student] = [await signIn("gerant", "m"), await signIn("eleve", "m")];
    const before = (await practice(student)).remainingMinutes;
    const lesson = await bookIn(manager, 24);
    const absence = await report(student, lesson.id);
    expect(absence).toEqual(expect.objectContaining({ type: "REPORTED_IN_TIME", status: "AWAITING_JUSTIFICATION", deductedMinutes: 30, restoredMinutes: 0 }));
    expect((await practice(student)).remainingMinutes).toBe(before - 30);
    const sent = await student(`/absence-reports/${absence.id}/documents`, { method: "POST", body: pdf() });
    expect([sent.status, sent.body.status, sent.body.restoredMinutes]).toEqual([200, "JUSTIFICATION_SUBMITTED", 30]);
    expect(sent.body).toEqual(expect.objectContaining({ restitution: expect.objectContaining({ origin: "AUTOMATIC", minutes: 30 }) }));
    expect((await practice(student)).remainingMinutes).toBe(before);
    expect((await giveBack(manager, absence.id)).body.code).toBe("NOTHING_TO_RESTORE");
  });

  it("prévenir tard : le justificatif ne rend rien ; seul le gérant peut rendre les heures, une fois, avec un motif", async () => {
    await start("isolated");
    const [manager, student, secretary, other] = [await signIn("gerant", "m"), await signIn("eleve", "m"), await signIn("secretaire", "m"), await signIn("autre-gerant", "m")];
    const before = (await practice(student)).remainingMinutes;
    const absence = await report(student, (await bookIn(manager, 23)).id);
    expect(absence).toEqual(expect.objectContaining({ type: "LATE_CANCELLATION", deductedMinutes: 30 }));
    expect((await student(`/absence-reports/${absence.id}/documents`, { method: "POST", body: pdf() })).body.restoredMinutes).toBe(0);
    expect((await practice(student)).remainingMinutes).toBe(before - 30);
    expect((await giveBack(secretary, absence.id)).status).toBe(403);
    expect((await giveBack(student, absence.id)).status).toBe(403);
    expect((await giveBack(other, absence.id)).status).toBe(404);
    expect((await giveBack(manager, absence.id, " ")).status).toBe(400);
    const { body } = await giveBack(manager, absence.id);
    expect(body).toEqual(expect.objectContaining({ restoredMinutes: 30, restitution: expect.objectContaining({ origin: "MANAGER", reason: "Panne de taxi vérifiée", restoredBy: expect.objectContaining({ displayName: "Serge Etoa" }) }) }));
    expect((await practice(student)).remainingMinutes).toBe(before);
    expect((await giveBack(manager, absence.id)).status).toBe(409);
  });

  it("le geste du gérant vaut aussi pour une absence constatée, sans justificatif", async () => {
    await start();
    const [manager, student, instructor] = [await signIn("gerant"), await signIn("eleve"), await signIn("moniteur")];
    const before = (await practice(student)).remainingMinutes;
    await instructor(`/lessons/${AWA_TODAY}/no-show`, { method: "POST", body: { occurredAt: at(0, "14:15") } });
    const absence = await read(manager, `/lessons/${AWA_TODAY}/absence`);
    expect(absence).toEqual(expect.objectContaining({ type: "NO_SHOW", deductedMinutes: 60 }));
    expect((await student(`/absence-reports/${absence.id}/documents`, { method: "POST", body: pdf() })).status).toBe(422);
    expect((await giveBack(manager, absence.id)).status).toBe(200);
    expect((await practice(student)).remainingMinutes).toBe(before + 60);
  });

  it("le moniteur voit l'absence et « justificatif fourni », jamais l'explication ni la pièce", async () => {
    await start("isolated");
    const [manager, student, instructor] = [await signIn("gerant", "m"), await signIn("eleve", "m"), await signIn("autre-moniteur", "m")];
    const lesson = await bookIn(manager, 30);
    const absence = await report(student, lesson.id);
    await student(`/absence-reports/${absence.id}/documents`, { method: "POST", body: pdf() });
    const seen = await read(instructor, `/lessons/${lesson.id}`);
    expect(seen).toEqual(expect.objectContaining({ absenceType: "REPORTED_IN_TIME", justificationProvided: true, absenceReportedAt: expect.any(String) }));
    for (const path of [`/lessons/${lesson.id}/absence`, `/absence-reports/${absence.id}/document`, `/sites/${AKWA}/absence-reports`]) expect((await instructor(path)).status).toBe(403);
    const everything = JSON.stringify([seen, await myLessons(instructor), await read(instructor, "/me/notifications?size=100")]);
    expect(everything).not.toContain("hôpital");
    expect((await manager(`/absence-reports/${absence.id}/document`)).status).toBe(200);
    expect((await read(manager, `/lessons/${lesson.id}/absence`)).reason).toContain("hôpital");
  });

  it("annulation par le gérant : imputable à l'auto-école, rien n'est déduit ; à l'élève, la retenue s'applique", async () => {
    await start("isolated");
    const [manager, student, instructor] = [await signIn("gerant", "m"), await signIn("eleve", "m"), await signIn("autre-moniteur", "m")];
    const before = (await practice(student)).remainingMinutes;
    const cancel = (id: string, origin?: string) => manager(`/lessons/${id}/cancellation`, { method: "POST", etag: '"1"', body: { reason: "Appel de la famille", origin } });
    const first = await bookIn(manager, 30);
    expect((await cancel(first.id)).status).toBe(400);
    expect((await cancel(first.id, "SCHOOL")).body).toEqual(expect.objectContaining({ status: "CANCELLED", cancellationOrigin: "SCHOOL", cancellationReason: "Appel de la famille" }));
    expect((await practice(student)).remainingMinutes).toBe(before);
    expect((await manager(`/lessons/${first.id}/absence`)).status).toBe(404);
    const second = await bookIn(manager, 30);
    expect((await cancel(second.id, "STUDENT")).body).toEqual(expect.objectContaining({ status: "CANCELLED", cancellationOrigin: "STUDENT" }));
    expect((await practice(student)).remainingMinutes).toBe(before - 30);
    // L'élève peut encore justifier, et retrouver ses heures.
    const absence = await read(student, `/lessons/${second.id}/absence`);
    await student(`/absence-reports/${absence.id}/documents`, { method: "POST", body: pdf() });
    expect((await practice(student)).remainingMinutes).toBe(before);
    expect(JSON.stringify(await myLessons(instructor))).not.toContain("famille");
  });

  it("le créneau libéré par une absence peut être proposé à un autre élève", async () => {
    await start("isolated");
    const [manager, student] = [await signIn("gerant", "m"), await signIn("eleve", "m")];
    const { body: lesson } = await plan(manager, { from: "09:00", to: "10:00" });
    await report(student, lesson.id);
    expect((await plan(manager, { enrollmentId: LUC, from: "09:00", to: "10:00" })).status).toBe(201);
  });

  const period = (day = SOON, from = "08:00", to = "12:00") => ({ startsAt: at(day, from), endsAt: at(day, to), reason: "Formation" });
  const ask = (instructor: Client, body = period()) => instructor("/me/absence-requests", { method: "POST", body });

  it("demande du moniteur : n'empêche rien tant qu'elle attend, bloque le planning une fois acceptée", async () => {
    await start("isolated");
    const [manager, instructor, other, otherManager] = [await signIn("gerant", "m"), await signIn("moniteur", "m"), await signIn("autre-moniteur", "m"), await signIn("autre-gerant", "m")];
    const { status, body: request } = await ask(instructor);
    expect([status, request.status]).toEqual([201, "PENDING"]);
    expect((await ask(instructor, { ...period(), endsAt: at(SOON, "07:00") })).status).toBe(400);
    const { body: lesson } = await plan(manager, { from: "09:00", to: "10:00" });
    const listed = (await read(manager, `/sites/${AKWA}/instructor-absences?status=PENDING&instructorId=${PEOPLE.paul}`)).items;
    expect(listed.map(item => [item.id, item.impactedLessons.map(entry => entry.id)])).toEqual([[request.id, [lesson.id]]]);
    const decide = (client: Client, decision = "ACCEPT") => client(`/instructor-absences/${request.id}/decisions`, { method: "POST", body: { decision } });
    expect((await decide(instructor)).status).toBe(403);
    expect((await decide(otherManager)).status).toBe(404);
    expect((await read(other, "/me/absence-requests")).items.map(item => item.id)).not.toContain(request.id);
    // Accepter n'attend pas la réorganisation : la séance touchée reste planifiée et signalée.
    expect((await decide(manager)).body).toEqual(expect.objectContaining({ status: "ACCEPTED", impactedLessons: [expect.objectContaining({ id: lesson.id, status: "PLANNED" })] }));
    expect((await decide(manager, "REFUSE")).body.code).toBe("INVALID_STATUS_TRANSITION");
    expect((await plan(manager, { enrollmentId: LUC, vehicleId: OTHER_CAR, from: "10:00", to: "11:00" })).body.conflicts.map(item => item.resource)).toEqual(["INSTRUCTOR"]);
    // Confiée à un autre moniteur, elle n'est plus à réorganiser.
    await manager(`/lessons/${lesson.id}/rescheduling`, { method: "POST", etag: '"1"', body: { instructorId: PEOPLE.estelle, vehicleId: CAR, startsAt: lesson.startsAt, endsAt: lesson.endsAt, reason: "Moniteur absent" } });
    expect((await read(instructor, "/me/absence-requests")).items[0]).toEqual(expect.objectContaining({ id: request.id, impactedLessons: [] }));
  });

  it("justificatif du moniteur : déposé par son auteur, lu par son gérant", async () => {
    await start("isolated");
    const [manager, instructor, other, secretary] = [await signIn("gerant", "m"), await signIn("moniteur", "m"), await signIn("autre-moniteur", "m"), await signIn("secretaire", "m")];
    const { body: request } = await ask(instructor);
    expect((await manager(`/instructor-absences/${request.id}/document`)).status).toBe(404);
    expect((await other(`/instructor-absences/${request.id}/documents`, { method: "POST", body: pdf() })).status).toBe(404);
    expect((await instructor(`/instructor-absences/${request.id}/documents`, { method: "POST", body: pdf() })).body).toEqual(expect.objectContaining({ justificationProvided: true, status: "PENDING" }));
    expect((await manager(`/instructor-absences/${request.id}/document`)).status).toBe(200);
    expect((await secretary(`/instructor-absences/${request.id}/document`)).status).toBe(403);
  });

  it("absence exceptionnelle déclarée par le gérant : effet immédiat, et conservée dans l'historique une fois annulée", async () => {
    await start("isolated");
    const [manager, instructor] = [await signIn("gerant", "m"), await signIn("moniteur", "m")];
    const { body: declared } = await manager(`/instructors/${PEOPLE.paul}/unavailabilities`, { method: "POST", body: period() });
    expect((await plan(manager, { from: "09:00", to: "10:00" })).status).toBe(409);
    expect((await manager(`/unavailabilities/${declared.id}`, { method: "DELETE" })).status).toBe(204);
    expect((await plan(manager, { from: "09:00", to: "10:00" })).status).toBe(201);
    const history = (await read(manager, `/sites/${AKWA}/instructor-absences?instructorId=${PEOPLE.paul}`)).items;
    expect(history).toEqual([expect.objectContaining({ id: declared.id, status: "CANCELLED", declaredBy: expect.objectContaining({ displayName: "Serge Etoa" }), cancelledBy: expect.objectContaining({ displayName: "Serge Etoa" }) })]);
    expect((await read(instructor, "/me/absence-requests")).items[0]!.status).toBe("CANCELLED");
  });

  it("les plages habituelles appartiennent au moniteur : le gérant les lit sans pouvoir les modifier", async () => {
    await start("isolated");
    const [manager, instructor, other] = [await signIn("gerant", "m"), await signIn("moniteur", "m"), await signIn("autre-moniteur", "m")];
    const slots = [{ day: "MONDAY", startsAt: "08:00", endsAt: "12:00" }];
    const put = (client: Client, siteId = AKWA) => client(`/instructors/${PEOPLE.paul}/availability`, { method: "PUT", body: { siteId, slots } });
    expect((await put(manager)).status).toBe(403);
    expect((await put(other)).status).toBe(404);
    expect((await put(instructor, BONAMOUSSADI)).status).toBe(403);
    expect((await put(instructor)).status).toBe(200);
    expect(await read(manager, `/instructors/${PEOPLE.paul}/availability`)).toEqual([expect.objectContaining({ slots })]);
  });

  it("avertissements avant de planifier : ils préviennent, et n'empêchent rien", async () => {
    await start("isolated");
    const [manager, student, instructor, secretary] = [await signIn("gerant", "m"), await signIn("eleve", "m"), await signIn("moniteur", "m"), await signIn("secretaire", "m")];
    const path = (day: number, from: string, to: string) => `/sites/${AKWA}/planning-warnings?${new URLSearchParams({ enrollmentId: AWA, instructorId: PEOPLE.paul, startsAt: at(day, from), endsAt: at(day, to) })}`;
    const warnings = async (day: number, from = "09:00", to = "10:00") => ((await read(manager, path(day, from, to))) as unknown as { warnings: string[] }).warnings;
    expect((await secretary(path(SOON, "09:00", "10:00"))).status).toBe(403);
    // Sans plage déclarée, l'élève est considéré comme disponible.
    expect(await warnings(SOON)).toEqual([]);
    expect(await warnings(SUNDAY)).toEqual(["SUNDAY"]);
    const afternoon = [{ day: dayName(SOON), startsAt: "14:00", endsAt: "18:00" }];
    expect((await student("/me/availability", { method: "PUT", body: { slots: afternoon } })).status).toBe(200);
    expect(await read(manager, `/enrollments/${AWA}/availability`)).toEqual({ slots: afternoon });
    expect((await instructor(`/enrollments/${AWA}/availability`)).status).toBe(403);
    await instructor(`/instructors/${PEOPLE.paul}/availability`, { method: "PUT", body: { siteId: AKWA, slots: afternoon } });
    await ask(instructor);
    expect(await warnings(SOON)).toEqual(["OUTSIDE_STUDENT_HOURS", "OUTSIDE_INSTRUCTOR_HOURS", "INSTRUCTOR_REQUEST_PENDING"]);
    expect(await warnings(SOON, "14:00", "15:00")).toEqual([]);
    for (const day of [SOON, SUNDAY]) expect((await plan(manager, { day, from: "09:00", to: "10:00" })).status).toBe(201);
  });

  it("aucun créneau proposé le dimanche, ni hors des plages de l'élève", async () => {
    await start("isolated");
    const [manager, student] = [await signIn("gerant", "m"), await signIn("eleve", "m")];
    const search = async (from: number, to: number) => (await read(manager, `/sites/${AKWA}/available-slots?enrollmentId=${AWA}&from=${at(from, "00:00")}&to=${at(to, "23:59")}&durationMinutes=60`)) as unknown as Json[];
    expect(await search(SUNDAY, SUNDAY)).toEqual([]);
    await student("/me/availability", { method: "PUT", body: { slots: [{ day: dayName(SOON), startsAt: "14:00", endsAt: "16:00" }] } });
    expect((await search(SOON, SOON + 2)).map(slot => slot.startsAt)).toEqual([at(SOON, "14:00"), at(SOON, "15:00")]);
  });
});

/** Paie la première échéance ; l'opérateur confirme à la deuxième lecture. */
async function payFirst(student: Client, enrollmentId: string) {
  const { installments } = await read(student, `/enrollments/${enrollmentId}/account`);
  const { body } = await student(`/enrollments/${enrollmentId}/payments`, { method: "POST", body: { installmentId: installments[0]!.id, method: "ORANGE_MONEY", phone: "237 612345678" } });
  await student(`/payments/${body.id}`);
  expect((await read(student, `/payments/${body.id}`)).status).toBe("SUCCEEDED");
  return body.id;
}
async function completeFile(secretary: Client, enrollmentId: string) {
  for (const document of (await read(secretary, `/enrollments/${enrollmentId}/documents`)).documents) await secretary(`/enrollment-documents/${document.id}/decisions`, { method: "POST", body: { decision: "VALIDATE" } });
  expect((await secretary(`/enrollments/${enrollmentId}/file-decisions`, { method: "POST", body: { decision: "COMPLETE" } })).status).toBe(200);
}
const activate = (manager: Client, enrollmentId: string) => manager(`/enrollments/${enrollmentId}/activation`, { method: "POST" });
const PERIOD = "from=2020-01-01&to=2099-12-31";
const total = (items: Json[], key: "grossAmount" | "commission" | "organizationNet") => items.reduce((sum, item) => sum + item[key].amount, 0);

describe("activation", () => {
  it("demande un dossier complet, puis la première échéance payée, et crédite les heures", async () => {
    await start();
    const [student, secretary, manager] = [await signIn("nouvel-eleve"), await signIn("secretaire"), await signIn("gerant")];
    const id = await submitDossier(student);
    expect(await activate(manager, id)).toEqual(expect.objectContaining({ status: 422, body: expect.objectContaining({ code: "ENROLLMENT_FILE_INCOMPLETE" }) }));
    await completeFile(secretary, id);
    expect(await activate(manager, id)).toEqual(expect.objectContaining({ status: 422, body: expect.objectContaining({ code: "FIRST_INSTALLMENT_UNPAID" }) }));
    await payFirst(student, id);
    expect((await activate(manager, id)).body.status).toBe("ACTIVE");
    expect((await practice(student, id)).remainingMinutes).toBe(1200);
    expect((await activate(manager, id)).body.code).toBe("INVALID_STATUS_TRANSITION");
  });

  it("une seule inscription active par permis pour un élève (RM-005)", async () => {
    await start();
    const [student, secretary, manager] = [await signIn("eleve"), await signIn("secretaire"), await signIn("gerant")];
    const id = await submitDossier(student);
    await completeFile(secretary, id);
    await payFirst(student, id);
    expect(await activate(manager, id)).toEqual(expect.objectContaining({ status: 409, body: expect.objectContaining({ code: "ACTIVE_ENROLLMENT_EXISTS" }) }));
  });
});

describe("finances", () => {
  it("un paiement se retrouve à l'identique chez le gérant, le super-gérant et l'administration", async () => {
    await start();
    const [student, manager, owner, admin] = [await signIn("nouvel-eleve"), await signIn("gerant"), await signIn("super-gerant"), await signIn("admin")];
    const figures = async () => ({
      site: await read(manager, `/sites/${AKWA}/dashboard?${PERIOD}`),
      network: await read(owner, `/organizations/${DEMO_ORGANIZATION}/dashboard?${PERIOD}`),
      platform: await read(admin, `/admin/dashboard?${PERIOD}`)
    });
    const before = await figures();
    const id = await submitDossier(student);
    const paymentId = await payFirst(student, id);
    const after = await figures();
    expect(after.site.grossCollected.amount - before.site.grossCollected.amount).toBe(100_000);
    expect(after.network.grossCollected.amount - before.network.grossCollected.amount).toBe(100_000);
    expect(after.platform.transactionVolume.amount - before.platform.transactionVolume.amount).toBe(100_000);
    expect(after.platform.transactionCount - before.platform.transactionCount).toBe(1);
    // Net = brut moins la commission, et la commission porte sur le montant hors taxes.
    const commission = (await read(admin, "/admin/commissions?size=100")).items.find(item => item.paymentId === paymentId)!;
    expect(commission.netOfTaxAmount.amount).toBeLessThan(commission.grossAmount.amount);
    expect(commission.commission.amount).toBe(Math.round(commission.netOfTaxAmount.amount * 0.05));
    expect(after.site.netCollected.amount - before.site.netCollected.amount).toBe(100_000 - commission.commission.amount);
    expect(after.platform.commissions.amount - before.platform.commissions.amount).toBe(commission.commission.amount);
  });

  it("les totaux sont la somme des lignes affichées", async () => {
    await start();
    const [manager, owner, admin, late] = [await signIn("gerant"), await signIn("super-gerant"), await signIn("admin"), `/sites/${AKWA}/receivables?overdueOnly=true&size=50`];
    const site = await read(manager, `/sites/${AKWA}/dashboard?${PERIOD}`);
    const payments = (await read(manager, `/sites/${AKWA}/payments?size=50`)).items as unknown as { amount: { amount: number } }[];
    expect(site.grossCollected.amount).toBe(payments.reduce((sum, item) => sum + item.amount.amount, 0));
    const overdue = (await read(manager, late)).items;
    expect(overdue.length).toBeGreaterThan(0);
    expect(site.overdueAmount.amount).toBe(overdue.reduce((sum, item) => sum + (item.installment as unknown as { amount: { amount: number } }).amount.amount, 0));
    expect(site.activeEnrollments).toBe((await read(manager, `/sites/${AKWA}/enrollments?status=ACTIVE`)).totalItems);
    const network = await read(owner, `/organizations/${DEMO_ORGANIZATION}/dashboard?${PERIOD}`);
    expect(network.sites).toHaveLength(3);
    expect(network.sites).toContainEqual(site);
    expect(network.activeStudents).toBe(network.sites.reduce((sum, item) => sum + item.activeEnrollments, 0));
    const commissions = (await read(admin, "/admin/commissions?size=100")).items;
    const platform = await read(admin, `/admin/dashboard?${PERIOD}`);
    expect([platform.transactionVolume.amount, platform.commissions.amount]).toEqual([total(commissions, "grossAmount"), total(commissions, "commission")]);
    expect(network.netCollected.amount).toBe(total(commissions, "organizationNet"));
    // Rien n'est encaissé dans une période vide.
    expect((await read(manager, `/sites/${AKWA}/dashboard?from=2020-01-01&to=2020-01-31`)).grossCollected.amount).toBe(0);
  });

  it("un nouveau barème est futur et ne change aucune commission passée", async () => {
    await start();
    const admin = await signIn("admin");
    const before = (await read(admin, "/admin/commissions?size=100")).items;
    const create = (effectiveFrom: string) => admin("/admin/commission-schedules", { method: "POST", body: { ratePercent: 9, effectiveFrom } });
    expect((await create(at(-1, "00:00"))).status).toBe(400);
    expect((await create(at(3, "00:00"))).status).toBe(201);
    const [student, id] = await signIn("nouvel-eleve").then(async client => [client, await submitDossier(client)] as const);
    const paymentId = await payFirst(student, id);
    const after = (await read(admin, "/admin/commissions?size=100")).items;
    expect(after.filter(item => item.paymentId !== paymentId)).toEqual(before);
    expect(after.find(item => item.paymentId === paymentId)!.commission.amount).toBe(4193);
  });
});

describe("lot 4 : offres et prix", () => {
  const xaf = (amount: number) => ({ amount, currency: "XAF" });
  const offerInput = (training: number, exam: number, installments = [training + exam]) => ({
    name: "Essai", licenceCategory: "B", trainingPrice: xaf(training), examFee: xaf(exam), theoryMinutes: 600, practicalMinutes: 600, includedServices: [], excludedServices: [], cancellationPolicy: "48 h", lateCancellationDeductionPercent: 10,
    refundPolicy: "Aucun", additionalDocuments: ["OTHER"], installments: installments.map((amount, index) => ({ rank: index + 1, amount: xaf(amount), dueDaysAfterSubmission: index * 30 })), validFrom: at(0, "00:00"), validUntil: at(300, "00:00")
  });

  it("le total est calculé par le serveur : un total envoyé est ignoré, l'échéancier est contrôlé", async () => {
    await start();
    const manager = await signIn("gerant");
    const create = (body: object) => manager(`/sites/${AKWA}/offers`, { method: "POST", body });
    const { body: offer } = await create({ ...offerInput(250_000, 50_000, [100_000, 200_000]), totalPrice: xaf(1), examFeeIncluded: false });
    expect(offer.totalPrice.amount).toBe(300_000);
    expect(offer).not.toHaveProperty("examFeeIncluded");
    expect((await create({ ...offerInput(250_000, 50_000, [100_000, 150_000]), totalPrice: xaf(250_000) })).body.code).toBe("INSTALLMENTS_TOTAL_MISMATCH");
    // La modification suit la même règle que la création.
    const { etag } = await manager(`/offers/${offer.id}`);
    expect((await manager(`/offers/${offer.id}`, { method: "PUT", etag, body: { ...offerInput(260_000, 50_000, [300_000]), totalPrice: xaf(300_000) } })).body.code).toBe("INSTALLMENTS_TOTAL_MISMATCH");
    expect((await manager(`/offers/${offer.id}`, { method: "PUT", etag, body: offerInput(260_000, 50_000) })).body.totalPrice.amount).toBe(310_000);
  });

  it("chaque offre de démonstration vaut formation + examen, et son échéancier aussi", async () => {
    await start();
    const { items } = await publicRead("/offers?size=100");
    expect(items.length).toBeGreaterThan(50);
    for (const offer of items) {
      expect(offer.totalPrice.amount).toBe(offer.trainingPrice.amount + offer.examFee.amount);
      expect((offer.installments as unknown as { amount: Json }[]).reduce((sum, item) => sum + item.amount.amount, 0)).toBe(offer.totalPrice.amount);
    }
    expect(new Set(items.map(offer => offer.examFee.amount)).size).toBeGreaterThan(1);
  });

  it("le même total partout, et un nouveau tarif ne touche pas un contrat signé", async () => {
    await start();
    const [student, manager] = [await signIn("nouvel-eleve"), await signIn("gerant")];
    const offer = (await publicRead(`/sites/${AKWA}/offers`)).items[0]!;
    const id = await submitDossier(student);
    const quote = (await student("/quotes", { method: "POST", body: { offerId: offer.id } })).body;
    expect((quote.lines as unknown as { amount: Json }[]).map(line => line.amount.amount)).toEqual([offer.trainingPrice.amount, offer.examFee.amount]);
    const contract = await read(student, `/enrollments/${id}/contract`);
    const account = await read(student, `/enrollments/${id}/account`);
    expect([quote.total, contract.totalPrice, account.netDue]).toEqual([offer.totalPrice, offer.totalPrice, offer.totalPrice]);
    expect([contract.trainingPrice, contract.examFee]).toEqual([offer.trainingPrice, offer.examFee]);

    // Une offre publiée ne se modifie pas : il faut la retirer, puis créer une version.
    const version = () => manager(`/offers/${offer.id}/versions`, { method: "POST", body: offerInput(400_000, 60_000) });
    expect((await version()).body.code).toBe("OFFER_STILL_PUBLISHED");
    await manager(`/offers/${offer.id}/withdrawal`, { method: "POST" });
    expect((await version()).body).toEqual(expect.objectContaining({ versionNumber: 2, status: "DRAFT", totalPrice: xaf(460_000) }));
    expect((await read(manager, `/offers/${offer.id}/versions`)).items.map(item => item.versionNumber)).toEqual([2, 1]);
    expect(await read(student, `/enrollments/${id}/contract`)).toEqual(contract);
    expect(await read(student, `/enrollments/${id}/account`)).toEqual(account);
  });

  it("les pièces de base viennent de l'administration, l'offre en ajoute, un dossier ouvert garde sa liste", async () => {
    await start();
    const [student, admin, manager] = [await signIn("nouvel-eleve"), await signIn("admin"), await signIn("gerant")];
    const { body: draft } = await manager(`/sites/${AKWA}/offers`, { method: "POST", body: offerInput(100_000, 0) });
    await manager(`/offers/${draft.id}/publication`, { method: "POST" });
    const open = async () => {
      const quote = (await student("/quotes", { method: "POST", body: { offerId: draft.id } })).body;
      return (await student("/enrollments", { method: "POST", body: { quoteId: quote.id } })).body.id;
    };
    const missing = async (id: string) => (await read(student, `/enrollments/${id}/documents`)).missing;
    const before = await open();
    expect(await missing(before)).toEqual(["IDENTITY_DOCUMENT", "MEDICAL_CERTIFICATE", "PHOTO", "OTHER"]);

    const publish = (documents: string[], effectiveFrom: string) => admin("/admin/licence-categories/B/document-requirements", { method: "POST", body: { documents, effectiveFrom } });
    expect((await publish(["PHOTO"], at(-1, "00:00"))).status).toBe(400);
    expect((await publish([], at(0, "00:00"))).status).toBe(400);
    expect((await publish(["IDENTITY_DOCUMENT"], at(5, "00:00"))).status).toBe(201);
    // Une liste future ne s'applique pas encore.
    expect((await publicRead(`/offers/${draft.id}`)).requiredDocuments).toHaveLength(4);
    expect((await publish(["PHOTO"], at(0, "00:00"))).status).toBe(201);
    expect((await publicRead(`/offers/${draft.id}`)).requiredDocuments).toEqual(["PHOTO", "OTHER"]);
    expect(await missing(await open())).toEqual(["PHOTO", "OTHER"]);
    expect(await missing(before)).toHaveLength(4);
    expect((await manager("/admin/licence-categories/B/document-requirements", { method: "POST", body: {} })).status).toBe(403);
  });
});

describe("lot 4 : dossiers", () => {
  it("« En attente » jusqu'à la première décision sur une pièce, puis « En cours d'examen »", async () => {
    await start();
    const [student, secretary] = [await signIn("nouvel-eleve"), await signIn("secretaire")];
    const id = await submitDossier(student);
    const status = async () => (await read(secretary, `/enrollments/${id}`)).fileStatus;
    expect(await status()).toBe("PENDING");
    const [first] = (await read(secretary, `/enrollments/${id}/documents`)).documents;
    expect(await status()).toBe("PENDING");
    await secretary(`/enrollment-documents/${first!.id}/decisions`, { method: "POST", body: { decision: "VALIDATE" } });
    expect(await status()).toBe("UNDER_REVIEW");
  });

  it("les dossiers se trient par date de soumission, les brouillons en dernier", async () => {
    await start();
    const secretary = await signIn("secretaire");
    const { items } = await read(secretary, `/sites/${AKWA}/enrollments?size=50&sort=submittedAt`);
    const dates = items.map(item => item.submittedAt);
    expect(dates.at(-1)).toBeUndefined();
    expect(dates.slice(0, -1)).toEqual([...dates.slice(0, -1)].sort());
    expect((await secretary(`/sites/${AKWA}/enrollments?sort=student`)).status).toBe(400);
  });

  it("une pièce expirée est signalée et bloque le dossier complet, jusqu'à son remplacement", async () => {
    await start();
    const [student, secretary] = [await signIn("nouvel-eleve"), await signIn("secretaire")];
    const id = await submitDossier(student);
    const documents = (await read(secretary, `/enrollments/${id}/documents`)).documents;
    const validate = (documentId: string, expiresAt?: string) => secretary(`/enrollment-documents/${documentId}/decisions`, { method: "POST", body: { decision: "VALIDATE", ...(expiresAt ? { expiresAt } : {}) } });
    await validate(documents[0]!.id, at(1, "12:00").slice(0, 10));
    expect((await validate(documents[1]!.id, at(-2, "12:00").slice(0, 10))).body.status).toBe("EXPIRED");
    await validate(documents[2]!.id);
    expect((await read(secretary, `/enrollments/${id}/documents`)).expired).toEqual(["MEDICAL_CERTIFICATE"]);
    const complete = () => secretary(`/enrollments/${id}/file-decisions`, { method: "POST", body: { decision: "COMPLETE" } });
    expect((await complete()).body.code).toBe("DOCUMENTS_NOT_ALL_VALID");
    const form = new FormData();
    form.append("documentType", "MEDICAL_CERTIFICATE");
    form.append("file", new Blob(["%PDF-1.1"]), "recent.pdf");
    const { body: replaced } = await student(`/enrollments/${id}/documents`, { method: "POST", body: form });
    await validate(replaced.id);
    expect((await complete()).status).toBe(200);
  });
});

describe("lot 4 : refus et remboursement", () => {
  const refuse = (manager: Client, id: string, reason = "Capacité atteinte") => manager(`/enrollments/${id}/refusal`, { method: "POST", body: { reason } });
  const payments = async (client: Client, id: string) => (await read(client, `/enrollments/${id}/payments`)).items;

  it("après un paiement, un seul remboursement est demandé, lisible par l'élève et par le gérant", async () => {
    await start();
    const [student, manager] = [await signIn("nouvel-eleve"), await signIn("gerant")];
    const id = await submitDossier(student);
    const paymentId = await payFirst(student, id);
    expect((await refuse(manager, id, " a ")).status).toBe(400);
    expect((await refuse(manager, id)).body).toEqual(expect.objectContaining({ status: "REFUSED", fileStatus: "REFUSED", fileDecisionReason: "Capacité atteinte" }));
    const [payment] = await payments(student, id);
    expect(payment!.refund).toEqual(expect.objectContaining({ paymentId, status: "REQUESTED", amount: { amount: 100_000, currency: "XAF" }, reason: "Capacité atteinte" }));
    // Un second refus est impossible et n'ouvre rien d'autre.
    expect((await refuse(manager, id)).body.code).toBe("INVALID_STATUS_TRANSITION");
    expect((await payments(student, id))[0]!.refund!.id).toBe(payment!.refund!.id);
    expect((await read(manager, `/sites/${AKWA}/payments?size=50`)).items.find(item => item.id === paymentId)!.refund!.id).toBe(payment!.refund!.id);
    expect((await read(student, "/me/notifications?size=1")).items[0]!.title).toBe("Inscription refusée");
  });

  it("sans paiement, un refus n'ouvre aucun remboursement et plus rien ne se paie", async () => {
    await start();
    const [student, manager] = [await signIn("nouvel-eleve"), await signIn("gerant")];
    const id = await submitDossier(student);
    const { installments } = await read(student, `/enrollments/${id}/account`);
    await refuse(manager, id);
    expect(await payments(student, id)).toEqual([]);
    const pay = await student(`/enrollments/${id}/payments`, { method: "POST", body: { installmentId: installments[0]!.id, method: "ORANGE_MONEY", phone: "237 612345678" } });
    expect([pay.status, pay.body.code]).toEqual([409, "INVALID_STATUS_TRANSITION"]);
    expect((await read(manager, `/sites/${AKWA}/balances?size=50`)).items.map(item => item.enrollmentId)).not.toContain(id);
  });

  it("un paiement confirmé après le refus est lui aussi remboursé", async () => {
    await start();
    const [student, manager] = [await signIn("nouvel-eleve"), await signIn("gerant")];
    const id = await submitDossier(student);
    const { installments } = await read(student, `/enrollments/${id}/account`);
    const { body: payment } = await student(`/enrollments/${id}/payments`, { method: "POST", body: { installmentId: installments[0]!.id, method: "ORANGE_MONEY", phone: "237 612345678" } });
    await refuse(manager, id);
    await student(`/payments/${payment.id}`);
    expect(await read(student, `/payments/${payment.id}`)).toEqual(expect.objectContaining({ status: "SUCCEEDED", refund: expect.objectContaining({ status: "REQUESTED" }) }));
  });

  it("seul le gérant du site refuse, et seulement une inscription soumise", async () => {
    await start("isolated");
    const [manager, other, secretary, owner] = [await signIn("gerant", "m"), await signIn("autre-gerant", "m"), await signIn("secretaire", "m"), await signIn("super-gerant", "m")];
    expect((await refuse(secretary, CHANTAL)).status).toBe(403);
    expect((await refuse(owner, CHANTAL)).status).toBe(403);
    expect((await refuse(other, CHANTAL)).status).toBe(404);
    expect((await refuse(manager, AWA)).status).toBe(409);
    expect((await refuse(manager, CHANTAL)).status).toBe(200);
  });
});

describe("lot 4 : suivi des paiements", () => {
  it("le solde est exact après chaque paiement, jusqu'à zéro", async () => {
    await start();
    const [student, manager] = [await signIn("nouvel-eleve"), await signIn("gerant")];
    const id = await submitDossier(student);
    const line = async (query = "") => (await read(manager, `/sites/${AKWA}/balances?size=50${query}`)).items.find(item => item.enrollmentId === id);
    const dashboard = () => read(manager, `/sites/${AKWA}/dashboard?${PERIOD}`);
    const before = await dashboard();
    const account = await read(student, `/enrollments/${id}/account`);
    let left = account.netDue.amount;
    expect((await line())!.balance.amount).toBe(left);
    for (const installment of account.installments as unknown as { id: string; amount: Json }[]) {
      const { body: payment } = await student(`/enrollments/${id}/payments`, { method: "POST", body: { installmentId: installment.id, method: "ORANGE_MONEY", phone: "237 612345678" } });
      await student(`/payments/${payment.id}`);
      await student(`/payments/${payment.id}`);
      left -= installment.amount.amount;
      const row = (await line())!;
      expect([row.balance.amount, row.paid.amount]).toEqual([left, account.netDue.amount - left]);
      expect((await read(student, `/enrollments/${id}/account`)).balance.amount).toBe(left);
    }
    expect(left).toBe(0);
    expect(await line("&unsettledOnly=true")).toBeUndefined();
    const after = await dashboard();
    expect(before.unsettledStudents - after.unsettledStudents).toBe(1);
    expect(before.outstandingAmount.amount - after.outstandingAmount.amount).toBe(account.netDue.amount);
  });

  it("chaque paiement nomme l'élève, l'offre, l'échéance et la référence ; les totaux sont la somme des lignes", async () => {
    await start("isolated");
    const [manager, other] = [await signIn("gerant", "m"), await signIn("autre-gerant", "m")];
    const rows = (await read(manager, `/sites/${AKWA}/payments?size=50`)).items;
    for (const row of rows) expect(row).toEqual(expect.objectContaining({ student: expect.objectContaining({ displayName: expect.any(String) }), offerName: expect.stringContaining("Akwa"), installmentRank: expect.any(Number), providerReference: expect.any(String), reconciledAt: expect.any(String) }));
    const balances = (await read(manager, `/sites/${AKWA}/balances?size=50&unsettledOnly=true`)).items;
    const site = await read(manager, `/sites/${AKWA}/dashboard?${PERIOD}`);
    expect(site.unsettledStudents).toBe(new Set(balances.map(item => item.student.id)).size);
    expect(site.outstandingAmount.amount).toBe(balances.reduce((sum, item) => sum + item.balance.amount, 0));
    expect((await other(`/sites/${AKWA}/balances`)).status).toBe(404);
  });
});

describe("demande d'une auto-école", () => {
  it("l'administration lit les pièces du demandeur ; l'approbation le rend super-gérant", async () => {
    await start();
    const [applicant, admin] = [await signIn("nouvel-eleve"), await signIn("admin")];
    const address = { line: "Rue fictive", city: "Douala" };
    const { body: application } = await applicant("/organizations", { method: "POST", body: { legalName: "Essai SARL", approvalNumber: "AGR-1", address, phone: "+237600000000", email: "essai@example.org" } });
    const form = new FormData();
    form.append("label", "Agrément");
    form.append("file", new Blob(["%PDF-1.1"]), "mon-agrement.pdf");
    await applicant(`/organizations/${application.id}/documents`, { method: "POST", body: form });
    expect(await read(admin, `/organizations/${application.id}/documents`)).toEqual([expect.objectContaining({ label: "Agrément", fileName: "mon-agrement.pdf" })]);

    expect((await applicant(`/organizations/${application.id}/dashboard?${PERIOD}`)).status).toBe(403);
    const decide = (decision: string) => admin(`/admin/organizations/${application.id}/decisions`, { method: "POST", body: { decision, reason: "Dossier conforme" } });
    expect((await decide("REACTIVATE")).body.code).toBe("INVALID_STATUS_TRANSITION");
    expect((await decide("APPROVE")).body.status).toBe("ACTIVE");
    expect((await decide("APPROVE")).status).toBe(409);
    expect((await read(applicant, "/me/context")).assignments).toContainEqual({ role: "SUPER_GERANT", organizationId: application.id });
    expect((await applicant(`/organizations/${application.id}/dashboard?${PERIOD}`)).status).toBe(200);
    expect((await applicant(`/organizations/${DEMO_ORGANIZATION}/dashboard?${PERIOD}`)).status).toBe(404);
  });
});

describe("notifications", () => {
  const unread = async (client: Client) => (await read(client, "/me/notifications?unreadOnly=true&size=100")).items.map(item => item.title);
  const clear = (...clients: Client[]) => Promise.all(clients.map(client => client("/me/notifications/read-all", { method: "POST" })));

  it("chaque étape du dossier prévient la bonne personne, et elle seule", async () => {
    await start();
    const [student, secretary, manager, other, instructor] = [await signIn("nouvel-eleve"), await signIn("secretaire"), await signIn("gerant"), await signIn("eleve"), await signIn("moniteur")];
    await clear(student, secretary, manager, other, instructor);
    const id = await submitDossier(student);
    expect(await unread(secretary)).toEqual(["Dossier à vérifier"]);
    const photo = (await read(secretary, `/enrollments/${id}/documents`)).documents[2]!;
    await secretary(`/enrollment-documents/${photo.id}/decisions`, { method: "POST", body: { decision: "REJECT", reason: "Photo floue" } });
    await secretary(`/enrollments/${id}/file-decisions`, { method: "POST", body: { decision: "INCOMPLETE", reason: "Photo à refaire" } });
    expect(await unread(student)).toEqual(["Dossier incomplet", "Pièce refusée"]);
    const form = new FormData();
    form.append("documentType", "PHOTO");
    form.append("file", new Blob(["%PDF-1.1"]), "nette.pdf");
    await student(`/enrollments/${id}/documents`, { method: "POST", body: form });
    expect(await unread(secretary)).toEqual(["Nouvelle pièce à vérifier", "Dossier à vérifier"]);
    expect(await unread(manager)).toEqual([]);
    await completeFile(secretary, id);
    expect(await unread(manager)).toEqual(["Inscription à valider"]);
    await clear(student);
    await payFirst(student, id);
    await activate(manager, id);
    expect(await unread(student)).toEqual(["Inscription active", "Paiement confirmé"]);
    // L'activation ne désigne aucun moniteur : le premier lien naît avec une séance.
    expect(await unread(instructor)).toEqual([]);
    expect(await unread(other)).toEqual([]);
  });

  it("absences : chacun est prévenu de ce qui le concerne, la secrétaire de rien", async () => {
    await start();
    const [manager, student, instructor, secretary] = [await signIn("gerant"), await signIn("eleve"), await signIn("moniteur"), await signIn("secretaire")];
    await clear(manager, student, instructor, secretary);
    const { body: lesson } = await plan(manager, { from: "09:00", to: "10:00" });
    await clear(student, instructor);
    const { body: absence } = await student(`/lessons/${lesson.id}/absence-reports`, { method: "POST", body: { reason: "Voyage" } });
    await student(`/absence-reports/${absence.id}/documents`, { method: "POST", body: pdf() });
    expect(await unread(manager)).toEqual(["Justificatif d’absence reçu", "Élève absent(e)"]);
    expect(await unread(instructor)).toEqual(["Élève absent(e)"]);
    expect(await unread(student)).toEqual(["Heures rendues"]);

    await plan(manager, { from: "10:00", to: "11:00" });
    await clear(manager, student, instructor);
    const body = { startsAt: at(SOON, "08:00"), endsAt: at(SOON, "12:00"), reason: "Opération du genou" };
    const decide = async (decision: string) => {
      const { body: request } = await instructor("/me/absence-requests", { method: "POST", body });
      return manager(`/instructor-absences/${request.id}/decisions`, { method: "POST", body: { decision } });
    };
    await decide("REFUSE");
    expect(await unread(manager)).toEqual(["Demande d’absence"]);
    expect(await unread(instructor)).toEqual(["Absence refusée"]);
    expect(await unread(student)).toEqual([]);
    await clear(manager, instructor);
    await decide("ACCEPT");
    expect(await unread(manager)).toEqual(["Moniteur absent", "Demande d’absence"]);
    expect(await unread(instructor)).toEqual(["Absence acceptée"]);
    expect(await unread(student)).toEqual(["Séance à réorganiser"]);
    expect(JSON.stringify(await read(student, "/me/notifications?size=100"))).not.toContain("genou");
    expect(await unread(secretary)).toEqual([]);
  });

  it("l'élève est prévenu d'une séance planifiée hors de ses plages", async () => {
    await start();
    const [manager, student] = [await signIn("gerant"), await signIn("eleve")];
    await student("/me/availability", { method: "PUT", body: { slots: [{ day: dayName(SOON), startsAt: "14:00", endsAt: "18:00" }] } });
    await clear(student);
    await plan(manager, { from: "15:00", to: "16:00" });
    expect(await unread(student)).toEqual(["Séance planifiée"]);
    await plan(manager, { from: "09:00", to: "10:00" });
    expect((await unread(student)).sort()).toEqual(["Séance hors de vos disponibilités", "Séance planifiée", "Séance planifiée"]);
  });

  it("séance planifiée, déplacée puis annulée ; absence constatée signalée au gérant", async () => {
    await start();
    const [manager, student, instructor, other] = [await signIn("gerant"), await signIn("eleve"), await signIn("moniteur"), await signIn("nouvel-eleve")];
    await clear(manager, student, instructor, other);
    const { body: lesson } = await plan(manager, { from: "09:00", to: "10:00" });
    const { etag } = await manager(`/lessons/${lesson.id}`);
    await manager(`/lessons/${lesson.id}/rescheduling`, { method: "POST", etag, body: { instructorId: PEOPLE.paul, vehicleId: CAR, startsAt: at(SOON, "11:00"), endsAt: at(SOON, "12:00"), reason: "Demande" } });
    await manager(`/lessons/${lesson.id}/cancellation`, { method: "POST", etag: (await manager(`/lessons/${lesson.id}`)).etag, body: { reason: "Pluie", origin: "SCHOOL" } });
    const expected = ["Séance annulée", "Séance déplacée", "Séance planifiée"];
    expect(await unread(student)).toEqual(expected);
    expect(await unread(instructor)).toEqual(expected);
    expect(await unread(manager)).toEqual([]);
    await instructor(`/lessons/${AWA_TODAY}/no-show`, { method: "POST", body: { occurredAt: at(0, "14:15") } });
    expect(await unread(manager)).toEqual(["Absence constatée"]);
    expect(await unread(other)).toEqual([]);
  });
});

describe("remise à zéro", () => {
  const reset = (origin: string) => fetch(`${base}/reset`, { method: "POST", redirect: "manual", headers: { origin }, body: new URLSearchParams({ redirect_uri: REDIRECT, state: "s" }) });

  it("rétablit les données de départ sans fermer les connexions, et seulement depuis la page de connexion", async () => {
    await start();
    const [student, manager] = [await signIn("nouvel-eleve"), await signIn("gerant")];
    await submitDossier(student);
    expect((await reset("http://ailleurs.example")).status).toBe(403);
    expect((await read(student, "/me/enrollments")).totalItems).toBe(1);
    expect((await reset(base)).headers.get("location")).toContain("reset=1");
    expect((await read(student, "/me/enrollments")).totalItems).toBe(0);
    expect(names(await read(manager, `/sites/${AKWA}/enrollments?size=50`))).not.toContain("Junior Mballa");
  });

  it("n'existe pas dans les tests isolés", async () => {
    await start("isolated");
    expect((await reset(base)).status).toBe(401);
  });
});
