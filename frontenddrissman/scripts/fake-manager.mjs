// Faux backend du gérant et du super-gérant (développement et tests seulement) : site, offres, planning, flotte, personnel, activation.
// Qui peut appeler chaque opération est décidé avant, d'après le contrat (fake-access.mjs).
import { randomUUID } from "node:crypto";
import { balancesOf, doualaDay, firstInstallmentPaid, iso, openRefund, receivablesOf, siteFigures } from "./fake-finance.mjs";
import { tell } from "./fake-notifications.mjs";
import { cancelInstructorAbsence, recordAbsence } from "./fake-absences.mjs";
import { checkLesson, creditQuotas, declareUnavailability, searchSlots, unavailabilitiesOf, warningsOf } from "./fake-planning.mjs";
import { managedOffer, managedSite, pricing } from "./fake-seed.mjs";

const OFFER_FIELDS = ["name", "licenceCategory", "taxAmount", "theoryMinutes", "practicalMinutes", "includedServices", "excludedServices", "cancellationPolicy", "lateCancellationDeductionPercent", "refundPolicy", "additionalDocuments", "installments", "validFrom", "validUntil", "capacity"];
const isAmount = money => Number.isInteger(money?.amount) && money.amount >= 0;
/** Contenu d'une offre reçue. Le total se calcule ici : un total envoyé par le navigateur est ignoré (décision 3). */
function readOffer(input) {
  if (!isAmount(input.trainingPrice) || !isAmount(input.examFee) || !input.installments?.length || !input.installments.every(item => isAmount(item.amount))) return { status: 400, code: "VALIDATION_FAILED" };
  const prices = pricing(input.trainingPrice.amount, input.examFee.amount);
  if (input.installments.reduce((total, item) => total + item.amount.amount, 0) !== prices.totalPrice.amount) return { status: 422, code: "INSTALLMENTS_TOTAL_MISMATCH" };
  return { content: { ...Object.fromEntries(OFFER_FIELDS.map(key => [key, input[key]])), ...prices } };
}

export function createManagerBackend(enrollmentBackend) {
  function makeLesson(enrollment, instructor, vehicle, start, end, meetingPoint) {
    return { id: randomUUID(), enrollmentId: enrollment.id, siteId: enrollment.siteId, student: enrollment.student, instructor, vehicle: { id: vehicle.id, registration: vehicle.registration }, startsAt: iso(start), endsAt: iso(end), durationMinutes: Math.round((end - start) / 60_000), ...(meetingPoint?.trim() ? { meetingPoint: meetingPoint.trim() } : {}), status: "PLANNED", version: 1 };
  }

  async function handle(request, url, session, send, response) {
    const state = session.world;
    const parts = url.pathname.replace(/^\/api\/v1/, "").split("/").filter(Boolean);
    const [root, id, sub] = parts;
    const method = request.method;

    const reply = (status, body, headers = {}) => {
      response.writeHead(status, { ...(body === undefined ? {} : { "Content-Type": status >= 400 ? "application/problem+json" : "application/json" }), ...headers });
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

    // --- Fiche du site : la vitrine lit la même donnée
    if (root === "sites" && id && !sub) {
      const site = state.sites.find(item => item.id === id);
      if (!site) return false;
      if (method === "PATCH") {
        const { name, address, phone, email, openingHours, licenceCategories } = await body();
        const input = Object.fromEntries(Object.entries({ name, address, phone, email, openingHours, licenceCategories }).filter(([, value]) => value !== undefined));
        if (openingHours?.some(item => !(item.opensAt < item.closesAt)) || [name, phone, address?.line, address?.city].includes("")) return fail(400, "VALIDATION_FAILED");
        if (stale(site)) return fail(412, "VERSION_CONFLICT");
        Object.assign(site, input, { version: site.version + 1 });
      }
      return tagged(managedSite(site));
    }

    // --- Finances
    if (root === "sites" && sub === "dashboard") return reply(200, siteFigures(state, id, { from: url.searchParams.get("from"), to: url.searchParams.get("to") }));
    if (root === "sites" && sub === "payments") {
      const { status, from, to } = Object.fromEntries(url.searchParams);
      const found = [...state.enrollments.values()].filter(item => item.siteId === id).flatMap(item => item.payments.map(entry => entry.payment));
      return page(found.filter(item => (!status || item.status === status) && (!from || doualaDay(item.createdAt) >= from) && (!to || doualaDay(item.createdAt) <= to)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    }
    if (root === "sites" && sub === "receivables") {
      const rows = receivablesOf(state, id);
      return page(url.searchParams.get("overdueOnly") === "true" ? rows.filter(row => row.daysLate > 0) : rows);
    }

    if (root === "sites" && sub === "balances") {
      const rows = balancesOf(state, id);
      return page(url.searchParams.get("unsettledOnly") === "true" ? rows.filter(row => row.balance.amount > 0) : rows);
    }

    // --- Offres
    if (root === "sites" && sub === "offers") {
      if (method === "GET") return page(state.offers.filter(item => item.siteId === id && (!url.searchParams.get("status") || item.status === url.searchParams.get("status"))).map(managedOffer));
      const { status, code, content } = readOffer(await body());
      if (code) return fail(status, code);
      const offer = { ...content, id: randomUUID(), siteId: id, offerVersionId: randomUUID(), versionNumber: 1, status: "DRAFT", version: 1 };
      state.offers.push(offer);
      return reply(201, managedOffer(offer));
    }
    if (root === "offers") {
      const offer = state.offers.find(item => item.id === id);
      if (!offer) return false;
      if (!sub && method === "GET") return tagged(managedOffer(offer));
      if (!sub && method === "PUT") {
        const { status, code, content } = readOffer(await body());
        if (offer.status !== "DRAFT") return fail(409, "OFFER_NOT_EDITABLE");
        if (stale(offer)) return fail(412, "VERSION_CONFLICT");
        if (code) return fail(status, code);
        Object.assign(offer, content, { version: offer.version + 1 });
        return tagged(managedOffer(offer));
      }
      if (sub === "publication") {
        if (offer.status !== "DRAFT") return fail(409, "OFFER_NOT_DRAFT");
        Object.assign(offer, { status: "PUBLISHED", publishedAt: iso(Date.now()), version: offer.version + 1 });
        const site = state.sites.find(item => item.id === offer.siteId);
        if (!site.licenceCategories.includes(offer.licenceCategory)) site.licenceCategories.push(offer.licenceCategory);
        return reply(200, managedOffer(offer));
      }
      if (sub === "withdrawal") {
        if (offer.status !== "PUBLISHED") return fail(409, "OFFER_NOT_PUBLISHED");
        Object.assign(offer, { status: "WITHDRAWN", version: offer.version + 1 });
        return reply(200, managedOffer(offer));
      }
      if (sub === "versions" && method === "GET") return page([offer, ...state.offerHistory.filter(item => item.id === id)].map(managedOffer));
      if (sub === "versions") {
        const { status, code, content } = readOffer(await body());
        if (!["WITHDRAWN", "EXPIRED"].includes(offer.status)) return fail(409, "OFFER_STILL_PUBLISHED");
        if (code) return fail(status, code);
        // L'ancienne version est conservée : les contrats signés continuent de s'y rapporter.
        state.offerHistory.unshift({ ...offer });
        Object.assign(offer, content, { offerVersionId: randomUUID(), versionNumber: offer.versionNumber + 1, status: "DRAFT", publishedAt: undefined, version: offer.version + 1 });
        return reply(201, managedOffer(offer));
      }
    }

    // --- Planning
    const once = async (scope, run) => {
      const key = `${session.persona.user.id}:${scope}:${request.headers["idempotency-key"]}`;
      if (!request.headers["idempotency-key"]) return fail(400, "VALIDATION_FAILED");
      const known = state.replay.get(key);
      if (known) return reply(known.status, known.body);
      const result = await run();
      if (result.status < 300) state.replay.set(key, result);
      return reply(result.status, result.body);
    };
    const problemOf = (status, code, extra = {}) => ({ status, body: { title: code, status, code, ...extra } });

    // L'élève est informé quand le gérant planifie hors de ses plages habituelles (décision 6).
    const warnStudent = lesson => {
      if (warningsOf(state, lesson.siteId, { ...lesson, studentId: lesson.student.id, instructorId: lesson.instructor.id }).includes("OUTSIDE_STUDENT_HOURS")) tell.outsideStudentHours(state, lesson);
    };
    if (root === "sites" && sub === "planning-warnings") {
      const { enrollmentId, instructorId, startsAt, endsAt } = Object.fromEntries(url.searchParams);
      const enrollment = state.enrollments.get(enrollmentId);
      if (enrollment?.siteId !== id || !(Date.parse(endsAt) > Date.parse(startsAt))) return fail(400, "VALIDATION_FAILED");
      return reply(200, { warnings: warningsOf(state, id, { studentId: enrollment.student.id, instructorId, startsAt, endsAt }) });
    }
    if (root === "sites" && sub === "lessons") {
      if (method === "GET") {
        const query = url.searchParams;
        return page(state.lessons.filter(item => item.siteId === id && item.startsAt >= query.get("from") && item.startsAt < query.get("to") && (!query.get("instructorId") || item.instructor.id === query.get("instructorId")) && (!query.get("vehicleId") || item.vehicle.id === query.get("vehicleId")) && (!query.get("status") || item.status === query.get("status"))).sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
      }
      const input = await body();
      return once("plan", () => {
        const { status, code, enrollment, instructor, vehicle, ...details } = checkLesson(state, id, input);
        if (code) return problemOf(status, code, details);
        const lesson = makeLesson(enrollment, instructor, vehicle, Date.parse(input.startsAt), Date.parse(input.endsAt), input.meetingPoint);
        state.lessons.push(lesson);
        tell.lessonPlanned(state, lesson);
        warnStudent(lesson);
        return { status: 201, body: lesson };
      });
    }
    if (root === "sites" && sub === "available-slots") {
      const slots = searchSlots(state, id, url.searchParams);
      return slots ? reply(200, slots) : fail(400, "VALIDATION_FAILED");
    }
    if (root === "lessons" && (!sub || ["cancellation", "rescheduling"].includes(sub))) {
      const lesson = state.lessons.find(item => item.id === id);
      if (!lesson) return false;
      if (!sub) return tagged(lesson);
      const input = await body();
      if (sub === "cancellation") {
        if (stale(lesson)) return fail(412, "VERSION_CONFLICT");
        if (lesson.status !== "PLANNED") return fail(409, "INVALID_STATUS_TRANSITION");
        if (!["STUDENT", "SCHOOL"].includes(input.origin) || !(input.reason?.trim().length >= 3)) return fail(400, "VALIDATION_FAILED");
        const me = { id: session.persona.user.id, displayName: session.persona.user.displayName };
        // Imputable à l'élève : mêmes règles que s'il avait signalé son absence. Imputable à l'auto-école : rien n'est déduit.
        if (input.origin === "STUDENT") recordAbsence(state, lesson, { by: me, reason: input.reason.trim(), status: "CANCELLED" });
        else Object.assign(lesson, { status: "CANCELLED", cancellationOrigin: "SCHOOL", version: lesson.version + 1 });
        lesson.cancellationReason = input.reason.trim();
        tell.lessonCancelled(state, lesson);
        return reply(200, lesson);
      }
      if (sub === "rescheduling") {
        return once(`move:${lesson.id}`, () => {
          if (stale(lesson)) return problemOf(412, "VERSION_CONFLICT");
          if (lesson.status !== "PLANNED") return problemOf(409, "INVALID_STATUS_TRANSITION");
          const { status, code, enrollment, instructor, vehicle, ...details } = checkLesson(state, lesson.siteId, input, lesson);
          if (code) return problemOf(status, code, details);
          const before = { ...lesson };
          Object.assign(lesson, { student: enrollment.student, instructor, vehicle: { id: vehicle.id, registration: vehicle.registration }, startsAt: iso(input.startsAt), endsAt: iso(input.endsAt), durationMinutes: Math.round((Date.parse(input.endsAt) - Date.parse(input.startsAt)) / 60_000), version: lesson.version + 1 });
          tell.lessonMoved(state, lesson, before);
          warnStudent(lesson);
          return { status: 200, body: lesson };
        });
      }
    }

    // --- Moniteurs, véhicules, personnel (absences : fake-absences.mjs)
    const unavailability = async siteIds => {
      const input = await body();
      if (!(Date.parse(input.endsAt) > Date.parse(input.startsAt)) || !input.reason?.trim()) return fail(400, "VALIDATION_FAILED");
      return reply(201, declareUnavailability(state, id, siteIds, input));
    };
    if (root === "instructors") {
      if (method === "GET") return reply(200, state.availability.get(id) ?? []);
      const input = await body();
      // Le moniteur saisit ses plages, sur le site où il est affecté (décision 1).
      if (!session.assignments.some(item => item.role === "MONITEUR" && item.siteId === input.siteId)) return fail(403, "FORBIDDEN");
      if (!input.slots?.every(slot => slot.startsAt < slot.endsAt)) return fail(400, "VALIDATION_FAILED");
      state.availability.set(id, [...(state.availability.get(id) ?? []).filter(item => item.siteId !== input.siteId), input]);
      return reply(200, input);
    }
    if (root === "unavailabilities" && method === "DELETE") {
      const item = state.unavailabilities.get(id);
      if (item.instructor && item.status !== "ACCEPTED") return fail(404, "NOT_FOUND");
      if (item.instructor) cancelInstructorAbsence(state, item, { id: session.persona.user.id, displayName: session.persona.user.displayName });
      else state.unavailabilities.delete(id);
      return reply(204);
    }
    if ((root === "sites" && sub === "vehicles") || root === "vehicles") {
      const vehicle = root === "vehicles" ? state.vehicles.find(item => item.id === id) : null;
      if (vehicle && sub === "unavailabilities") return method === "GET" ? page(unavailabilitiesOf(state, id, url.searchParams.get("from"))) : unavailability([vehicle.siteId]);
      if (sub && root === "vehicles") return false;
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
      if (input.role === "MONITEUR" && !input.licenceCategories?.length) return fail(422, "LICENCE_CATEGORIES_REQUIRED");
      if (state.assignments.some(item => item.siteId === id && item.user.id === input.userId && !item.revokedAt)) return fail(409, "ASSIGNMENT_ALREADY_EXISTS");
      // Un moniteur n'a qu'un site (décision 1) : le changer de site demande d'abord une révocation.
      if (input.role === "MONITEUR" && state.assignments.some(item => item.role === "MONITEUR" && item.user.id === input.userId && !item.revokedAt)) return fail(409, "INSTRUCTOR_ALREADY_ASSIGNED");
      const created = { id: randomUUID(), siteId: id, user: { id: input.userId, displayName: state.users.get(input.userId) ?? "Nouveau membre" }, role: input.role, licenceCategories: input.licenceCategories, startedAt: iso(Date.now()) };
      state.assignments.push(created);
      return reply(201, created);
    }
    if (root === "assignments" && sub === "revocation") {
      const assignment = state.assignments.find(item => item.id === id);
      if (!assignment) return false;
      assignment.revokedAt = iso(Date.now());
      return reply(204);
    }

    // --- Inscriptions
    if (root === "enrollments" && sub === "refusal") {
      const enrollment = state.enrollments.get(id);
      const reason = (await body()).reason?.trim() ?? "";
      if (reason.length < 3 || reason.length > 1000) return fail(400, "VALIDATION_FAILED");
      if (enrollment.status !== "SUBMITTED") return fail(409, "INVALID_STATUS_TRANSITION");
      Object.assign(enrollment, { status: "REFUSED", fileStatus: "REFUSED", fileDecisionReason: reason });
      for (const { payment } of enrollment.payments) openRefund(payment, reason, randomUUID);
      tell.enrollmentRefused(state, enrollment, reason);
      return reply(200, enrollmentBackend.publicEnrollment(enrollment));
    }
    if (root === "enrollments" && sub === "activation") {
      const enrollment = state.enrollments.get(id);
      if (!enrollment) return false;
      if (enrollment.status !== "SUBMITTED") return fail(409, "INVALID_STATUS_TRANSITION");
      if (enrollment.fileStatus !== "COMPLETE") return fail(422, "ENROLLMENT_FILE_INCOMPLETE");
      // Première échéance réellement encaissée (RM-GER-002) ; une seule inscription active par permis (RM-005).
      if (!firstInstallmentPaid(enrollment)) return fail(422, "FIRST_INSTALLMENT_UNPAID");
      if ([...state.enrollments.values()].some(item => item !== enrollment && item.status === "ACTIVE" && item.student.id === enrollment.student.id && item.licenceCategory === enrollment.licenceCategory)) return fail(409, "ACTIVE_ENROLLMENT_EXISTS");
      Object.assign(enrollment, { status: "ACTIVE", activatedAt: iso(Date.now()) });
      creditQuotas(state, enrollment);
      tell.enrollmentActivated(state, enrollment);
      return reply(200, enrollmentBackend.publicEnrollment(enrollment));
    }
    return false;
  }

  return { handle };
}
