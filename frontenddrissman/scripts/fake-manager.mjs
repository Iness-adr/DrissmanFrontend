// Faux backend du gérant (développement et tests seulement) : offres, planning, flotte, personnel, activation.
import { randomUUID } from "node:crypto";

const ORGANIZATION = "00000000-0000-4000-8000-00000000000a";
const iso = value => new Date(value).toISOString();
const money = amount => ({ amount, currency: "XAF" });

/** Lendemain à 09:00, heure de Douala (08:00 UTC). */
function tomorrow(hourUtc) {
  const date = new Date(Date.now() + 86_400_000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.getTime();
}

export function createManagerBackend(enrollmentBackend) {
  const states = new Map();

  function stateOf(token) {
    if (!states.has(token)) states.set(token, { sites: new Set(), offers: [], lessons: [], vehicles: [], assignments: [], availability: new Map(), unavailabilities: new Map(), replay: new Map() });
    return states.get(token);
  }

  function seed(state, enrollments, siteId) {
    if (state.sites.has(siteId)) return;
    state.sites.add(siteId);
    const instructor = { id: randomUUID(), displayName: "Moniteur Kamga" };
    const vehicle = { id: randomUUID(), siteId, registration: "LT-001-AA", brand: "Toyota", model: "Yaris", licenceCategories: ["B"], trackingEnabled: false, version: 1 };
    state.vehicles.push(vehicle);
    for (const [user, role, licenceCategories] of [[instructor, "MONITEUR", ["B"]], [{ id: randomUUID(), displayName: "Secrétaire Ngo" }, "SECRETAIRE"]]) {
      state.assignments.push({ id: randomUUID(), siteId, user, role, ...(licenceCategories ? { licenceCategories } : {}), startedAt: iso(Date.now() - 86_400_000) });
    }
    const dossier = (name, status) => {
      const id = randomUUID();
      const installmentId = randomUUID();
      const enrollment = {
        id, student: { id: randomUUID(), displayName: name }, organizationId: ORGANIZATION, siteId, offerVersionId: randomUUID(), quoteId: randomUUID(), licenceCategory: "B",
        status, fileStatus: "COMPLETE", createdAt: iso(Date.now()), submittedAt: iso(Date.now()),
        documents: [{ id: randomUUID(), documentType: "IDENTITY_DOCUMENT", versionNumber: 1, fileName: "piece.pdf", status: "VALID", uploadedAt: iso(Date.now()) }],
        payments: [], account: { enrollmentId: id, netDue: money(75000), paid: money(75000), adjustments: money(0), balance: money(0), charges: [], installments: [{ id: installmentId, rank: 1, amount: money(75000), dueDate: iso(Date.now()).slice(0, 10), status: "PAID" }] }
      };
      enrollments.set(id, enrollment);
      return enrollment;
    };
    dossier("Candidate Golf", "SUBMITTED");
    const student = dossier("Candidat Hotel", "ACTIVE");
    state.lessons.push(makeLesson(student, instructor, vehicle, tomorrow(8), tomorrow(10), "Carrefour Akwa"));
    state.offers.push(
      { id: randomUUID(), siteId, versionId: randomUUID(), versionNumber: 1, status: "DRAFT", name: "Permis B brouillon", licenceCategory: "B", trainingPrice: money(100000), examFee: money(25000), examFeeIncluded: true, totalPrice: money(125000), theoryMinutes: 1200, practicalMinutes: 1200, includedServices: ["Code"], excludedServices: [], cancellationPolicy: "24 h à l’avance.", lateCancellationDeductionPercent: 50, refundPolicy: "Aucun remboursement.", installments: [{ rank: 1, amount: money(125000), dueDaysAfterSubmission: 0 }], validFrom: iso(Date.now()), validUntil: iso(Date.now() + 31_536_000_000), version: 1 }
    );
  }

  function makeLesson(enrollment, instructor, vehicle, start, end, meetingPoint) {
    return { id: randomUUID(), enrollmentId: enrollment.id, siteId: enrollment.siteId, student: enrollment.student, instructor, vehicle: { id: vehicle.id, registration: vehicle.registration }, startsAt: iso(start), endsAt: iso(end), durationMinutes: Math.round((end - start) / 60_000), meetingPoint, status: "PLANNED", version: 1 };
  }

  async function handle(request, url, token, send, response) {
    const state = stateOf(token);
    const enrollmentState = enrollmentBackend.stateOf(token);
    const parts = url.pathname.replace(/^\/api\/v1/, "").split("/").filter(Boolean);
    const [root, id, sub] = parts;
    const method = request.method;

    const reply = (status, body, headers = {}) => {
      response.writeHead(status, { "Content-Type": status >= 400 ? "application/problem+json" : "application/json", ...headers });
      response.end(body === undefined ? "" : JSON.stringify(body));
    };
    const fail = (status, code, extra = {}) => reply(status, { title: code, status, code, ...extra });
    const tagged = item => reply(200, item, { ETag: `"${item.version}"` });
    const stale = item => request.headers["if-match"] !== `"${item.version}"`;
    const page = items => {
      const size = Number(url.searchParams.get("size") ?? 20);
      const number = Number(url.searchParams.get("page") ?? 0);
      return reply(200, { items: items.slice(number * size, (number + 1) * size), page: number, size, totalItems: items.length });
    };
    const body = async () => {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      return JSON.parse(Buffer.concat(chunks).toString() || "{}");
    };

    if (root === "sites" && ["offers", "lessons", "vehicles", "assignments", "available-slots", "enrollments", "dashboard", "payments", "receivables"].includes(sub)) {
      enrollmentState.seeded = true; // pas de données du secrétariat pour le gérant
      seed(state, enrollmentState.enrollments, id);
    }

    // --- Finances (montants fictifs, stables d'un appel à l'autre)
    if (root === "sites" && sub === "dashboard") {
      const from = url.searchParams.get("from") ?? iso(Date.now()).slice(0, 10);
      const net = 700_000 + (Number(from.slice(5, 7)) % 6) * 90_000;
      return reply(200, { siteId: id, from, to: url.searchParams.get("to") ?? from, activeEnrollments: 1, pendingFiles: 0, lessonsPlanned: 4, lessonsCompleted: 2, grossCollected: money(net + 25_000), netCollected: money(net), overdueAmount: money(120_000) });
    }
    if (root === "sites" && sub === "payments") {
      return page([["ORANGE_MONEY", "SUCCEEDED", 75_000], ["MTN_MOBILE_MONEY", "SUCCEEDED", 140_000], ["CARD", "PENDING", 50_000]].map(([method, status, amount], index) => ({ id: randomUUID(), enrollmentId: randomUUID(), installmentId: randomUUID(), amount: money(amount), method, status, createdAt: iso(Date.now() - index * 86_400_000) })));
    }
    if (root === "sites" && sub === "receivables") {
      const rows = [["Candidat Hotel", 80_000, 12], ["Candidate Golf", 40_000, 0]].map(([name, amount, daysLate]) => ({ enrollmentId: randomUUID(), student: { id: randomUUID(), displayName: name }, installment: { id: randomUUID(), rank: 2, amount: money(amount), dueDate: iso(Date.now() - daysLate * 86_400_000).slice(0, 10), status: daysLate ? "OVERDUE" : "DUE" }, daysLate }));
      return page(url.searchParams.get("overdueOnly") === "true" ? rows.filter(row => row.daysLate > 0) : rows);
    }

    // --- Offres
    if (root === "sites" && sub === "offers") {
      if (method === "GET") return page(state.offers.filter(item => item.siteId === id && (!url.searchParams.get("status") || item.status === url.searchParams.get("status"))));
      const input = await body();
      if (input.installments.reduce((total, item) => total + item.amount.amount, 0) !== input.totalPrice.amount) return fail(422, "INSTALLMENTS_TOTAL_MISMATCH");
      const offer = { ...input, id: randomUUID(), siteId: id, versionId: randomUUID(), versionNumber: 1, status: "DRAFT", version: 1 };
      state.offers.push(offer);
      return reply(201, offer);
    }
    if (root === "offers") {
      const offer = state.offers.find(item => item.id === id);
      if (!offer) return false;
      if (!sub && method === "GET") return tagged(offer);
      if (!sub && method === "PUT") {
        const input = await body();
        if (offer.status !== "DRAFT") return fail(409, "OFFER_NOT_EDITABLE");
        if (stale(offer)) return fail(412, "VERSION_CONFLICT");
        Object.assign(offer, input, { version: offer.version + 1 });
        return tagged(offer);
      }
      if (sub === "publication") {
        if (offer.status !== "DRAFT") return fail(409, "OFFER_NOT_DRAFT");
        Object.assign(offer, { status: "PUBLISHED", publishedAt: iso(Date.now()), version: offer.version + 1 });
        return reply(200, offer);
      }
      if (sub === "withdrawal") {
        if (offer.status !== "PUBLISHED") return fail(409, "OFFER_NOT_PUBLISHED");
        Object.assign(offer, { status: "WITHDRAWN", version: offer.version + 1 });
        return reply(200, offer);
      }
      if (sub === "versions" && method === "GET") return page([offer]);
    }

    // --- Planning
    const conflictFor = (input, ignore) => {
      const clash = state.lessons.find(item => item.id !== ignore && item.status === "PLANNED" && (item.instructor.id === input.instructorId || item.vehicle.id === input.vehicleId) && Date.parse(input.startsAt) < Date.parse(item.endsAt) && Date.parse(item.startsAt) < Date.parse(input.endsAt));
      if (!clash) return null;
      const length = Date.parse(input.endsAt) - Date.parse(input.startsAt);
      const start = Date.parse(clash.endsAt);
      const instructor = state.assignments.find(item => item.user.id === input.instructorId)?.user;
      return {
        conflicts: [{ resource: clash.instructor.id === input.instructorId ? "INSTRUCTOR" : "VEHICLE", resourceId: clash.instructor.id === input.instructorId ? clash.instructor.id : clash.vehicle.id, startsAt: clash.startsAt, endsAt: clash.endsAt }],
        alternatives: [{ startsAt: iso(start), endsAt: iso(start + length), instructor, vehicleId: input.vehicleId }]
      };
    };
    const once = async (scope, run) => {
      const key = `${scope}:${request.headers["idempotency-key"]}`;
      if (!request.headers["idempotency-key"]) return fail(400, "VALIDATION_FAILED");
      const known = state.replay.get(key);
      if (known) return reply(known.status, known.body);
      const result = await run();
      if (result.status < 300) state.replay.set(key, result);
      return reply(result.status, result.body);
    };
    const problemOf = (status, code, extra = {}) => ({ status, body: { title: code, status, code, ...extra } });

    if (root === "sites" && sub === "lessons") {
      if (method === "GET") {
        const query = url.searchParams;
        return page(state.lessons.filter(item => item.siteId === id && item.startsAt >= query.get("from") && item.startsAt < query.get("to") && (!query.get("instructorId") || item.instructor.id === query.get("instructorId")) && (!query.get("vehicleId") || item.vehicle.id === query.get("vehicleId"))).sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
      }
      const input = await body();
      return once("plan", () => {
        const conflict = conflictFor(input);
        if (conflict) return problemOf(409, "SCHEDULE_CONFLICT", conflict);
        const enrollment = enrollmentState.enrollments.get(input.enrollmentId);
        const instructor = state.assignments.find(item => item.user.id === input.instructorId)?.user;
        const vehicle = state.vehicles.find(item => item.id === input.vehicleId);
        if (enrollment?.status !== "ACTIVE") return problemOf(422, "ENROLLMENT_NOT_ACTIVE");
        const lesson = makeLesson(enrollment, instructor, vehicle, Date.parse(input.startsAt), Date.parse(input.endsAt), input.meetingPoint);
        state.lessons.push(lesson);
        return { status: 201, body: lesson };
      });
    }
    if (root === "sites" && sub === "available-slots") {
      const from = new Date(url.searchParams.get("from")).getTime();
      const start = from + 13 * 3_600_000;
      const instructor = state.assignments.find(item => item.role === "MONITEUR" && item.siteId === id)?.user;
      return reply(200, [{ startsAt: iso(start), endsAt: iso(start + Number(url.searchParams.get("durationMinutes")) * 60_000), instructor, vehicleId: state.vehicles.find(item => item.siteId === id)?.id }]);
    }
    if (root === "lessons") {
      const lesson = state.lessons.find(item => item.id === id);
      if (!lesson) return false;
      if (!sub) return tagged(lesson);
      const input = await body();
      if (sub === "cancellation") {
        if (stale(lesson)) return fail(412, "VERSION_CONFLICT");
        Object.assign(lesson, { status: "CANCELLED", version: lesson.version + 1 });
        return reply(200, lesson);
      }
      if (sub === "rescheduling") {
        return once(`move:${lesson.id}`, () => {
          if (stale(lesson)) return problemOf(412, "VERSION_CONFLICT");
          const conflict = conflictFor(input, lesson.id);
          if (conflict) return problemOf(409, "SCHEDULE_CONFLICT", conflict);
          Object.assign(lesson, { startsAt: input.startsAt, endsAt: input.endsAt, durationMinutes: Math.round((Date.parse(input.endsAt) - Date.parse(input.startsAt)) / 60_000), version: lesson.version + 1 });
          return { status: 200, body: lesson };
        });
      }
    }

    // --- Moniteurs, véhicules, personnel
    const unavailability = async () => {
      const item = { id: randomUUID(), ...(await body()), impactedLessons: [] };
      item.impactedLessons = state.lessons.filter(lesson => lesson.status === "PLANNED" && (lesson.instructor.id === id || lesson.vehicle.id === id) && item.startsAt < lesson.endsAt && lesson.startsAt < item.endsAt);
      state.unavailabilities.set(item.id, item);
      return reply(201, item);
    };
    if (root === "instructors") {
      if (sub === "unavailabilities") return unavailability();
      if (method === "GET") return reply(200, state.availability.get(id) ?? []);
      const input = await body();
      state.availability.set(id, [...(state.availability.get(id) ?? []).filter(item => item.siteId !== input.siteId), input]);
      return reply(200, input);
    }
    if (root === "unavailabilities" && method === "DELETE") {
      state.unavailabilities.delete(id);
      return reply(204);
    }
    if ((root === "sites" && sub === "vehicles") || root === "vehicles") {
      if (root === "vehicles" && sub === "unavailabilities") return unavailability();
      const vehicle = root === "vehicles" ? state.vehicles.find(item => item.id === id) : null;
      if (method === "GET") return vehicle ? tagged(vehicle) : page(state.vehicles.filter(item => item.siteId === id));
      const input = await body();
      if (state.vehicles.some(item => item !== vehicle && item.registration === input.registration)) return fail(409, "REGISTRATION_ALREADY_EXISTS");
      if (vehicle) {
        if (stale(vehicle)) return fail(412, "VERSION_CONFLICT");
        Object.assign(vehicle, input, { version: vehicle.version + 1 });
        return tagged(vehicle);
      }
      const created = { ...input, id: randomUUID(), siteId: id, trackingEnabled: false, version: 1 };
      state.vehicles.push(created);
      return reply(201, created);
    }
    if (root === "sites" && sub === "assignments") {
      const role = url.searchParams.get("role");
      if (method === "GET") return page(state.assignments.filter(item => item.siteId === id && (!role || item.role === role)));
      const input = await body();
      if (state.assignments.some(item => item.siteId === id && item.user.id === input.userId && !item.revokedAt)) return fail(409, "ASSIGNMENT_ALREADY_EXISTS");
      const created = { id: randomUUID(), siteId: id, user: { id: input.userId, displayName: "Nouveau compte" }, role: input.role, licenceCategories: input.licenceCategories, startedAt: iso(Date.now()) };
      state.assignments.push(created);
      return reply(201, created);
    }
    if (root === "assignments" && sub === "revocation") {
      const assignment = state.assignments.find(item => item.id === id);
      if (!assignment) return false;
      assignment.revokedAt = iso(Date.now());
      return reply(200, assignment);
    }

    // --- Inscriptions
    if (root === "enrollments" && (sub === "activation" || sub === "instructor")) {
      const enrollment = enrollmentState.enrollments.get(id);
      if (!enrollment) return false;
      if (sub === "instructor") {
        const input = await body();
        enrollment.instructor = state.assignments.find(item => item.user.id === input.instructorId)?.user;
      } else {
        if (enrollment.status !== "SUBMITTED") return fail(409, "INVALID_STATUS_TRANSITION");
        if (enrollment.fileStatus !== "COMPLETE") return fail(422, "ENROLLMENT_FILE_INCOMPLETE");
        Object.assign(enrollment, { status: "ACTIVE", activatedAt: iso(Date.now()) });
      }
      return reply(200, Object.fromEntries(Object.entries(enrollment).filter(([key]) => !["documents", "payments", "account"].includes(key))));
    }
    return false;
  }

  return { handle };
}
