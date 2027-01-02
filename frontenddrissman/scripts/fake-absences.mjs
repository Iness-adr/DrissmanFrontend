// Absences du faux backend (développement et tests seulement) : élève, moniteur, décisions du gérant.
// Décision 5 de ARBITRAGES-FONCTIONNELS.pdf et réponses de janvier 2027 (P-01, P-11 à P-14).
import { randomUUID } from "node:crypto";
import { iso } from "./fake-finance.mjs";
import { tell } from "./fake-notifications.mjs";
import { debitLesson, impactedBy, restoreLesson } from "./fake-planning.mjs";

const HOUR = 3_600_000;
const NOTICE = 24 * HOUR;
const JUSTIFICATION_DELAY = 48 * HOUR;
const PDF = "%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF";

/**
 * Enregistre l'absence d'un élève et retient les heures prévues par son offre.
 * `type` : REPORTED_IN_TIME (au moins 24 h avant), LATE_CANCELLATION, ou NO_SHOW (constatée par le moniteur).
 */
export function recordAbsence(world, lesson, { by, reason, type, status, at = Date.now(), id = randomUUID() }) {
  const kind = type ?? (Date.parse(lesson.startsAt) - at >= NOTICE ? "REPORTED_IN_TIME" : "LATE_CANCELLATION");
  Object.assign(lesson, { status: status ?? (kind === "REPORTED_IN_TIME" ? "CANCELLED" : "ABSENT"), absenceType: kind, absenceReportedAt: iso(at), justificationProvided: false, version: lesson.version + 1, ...(kind === "NO_SHOW" ? {} : { cancellationOrigin: "STUDENT" }) });
  const report = {
    id, siteId: lesson.siteId, lessonId: lesson.id, reportedBy: by, reason, type: kind, reportedAt: iso(at), justificationProvided: false,
    status: kind === "NO_SHOW" ? "RECORDED" : "AWAITING_JUSTIFICATION", restoredMinutes: 0, deductedMinutes: debitLesson(world, lesson, at),
    ...(kind === "NO_SHOW" ? {} : { justificationDeadline: iso(at + JUSTIFICATION_DELAY) })
  };
  world.absences.set(report.id, report);
  return report;
}

/** Rend les minutes encore retenues, avec la trace de la restitution. */
function restore(world, report, lesson, trace) {
  const minutes = restoreLesson(world, lesson);
  if (minutes > 0) Object.assign(report, { restoredMinutes: report.restoredMinutes + minutes, restitution: { ...trace, minutes, restoredAt: iso(Date.now()) } });
  return minutes;
}

/** Dépôt du justificatif. Personne ne le juge : il rend les heures si l'élève avait prévenu 24 h avant, et seulement alors. */
export function addJustification(world, report) {
  const lesson = world.lessons.find(item => item.id === report.lessonId);
  Object.assign(report, { status: "JUSTIFICATION_SUBMITTED", justificationProvided: true });
  Object.assign(lesson, { justificationProvided: true, version: lesson.version + 1 });
  if (report.type === "REPORTED_IN_TIME") restore(world, report, lesson, { origin: "AUTOMATIC" });
}

export const absenceView = (world, report) => ({ ...report, siteId: undefined, lesson: world.lessons.find(item => item.id === report.lessonId) });

/** Une absence de moniteur avec les séances planifiées qu'elle touche, recalculées à chaque lecture. */
const instructorAbsenceView = (world, item) => ({ ...item, resourceId: undefined, siteIds: undefined, impactedLessons: ["PENDING", "ACCEPTED"].includes(item.status) ? impactedBy(world, item) : [] });
const absencesOf = world => [...world.unavailabilities.values()].filter(item => item.instructor);

/** Ajoute une absence de moniteur : demande à décider (PENDING) ou déclaration du gérant, qui vaut décision (ACCEPTED). */
export function addInstructorAbsence(world, { instructor, by, startsAt, endsAt, reason, status, at = Date.now(), id = randomUUID() }) {
  const siteIds = world.assignments.filter(item => item.user.id === instructor.id && !item.revokedAt).map(item => item.siteId);
  const item = { id, resourceId: instructor.id, siteIds, instructor, startsAt: iso(startsAt), endsAt: iso(endsAt), reason, status, declaredBy: by, declaredAt: iso(at), justificationProvided: false };
  world.unavailabilities.set(id, item);
  return item;
}

/** L'absence reste dans l'historique : elle est marquée annulée, jamais effacée (P-01). */
export function cancelInstructorAbsence(world, item, by) {
  Object.assign(item, { status: "CANCELLED", cancelledBy: by, cancelledAt: iso(Date.now()) });
  tell.instructorAbsenceCancelled(world, item);
}

/** Annonce une absence acceptée : le moniteur, le gérant et les élèves des séances touchées (décision 5). */
function announce(world, item, declared) {
  tell.instructorAbsenceAccepted(world, item, impactedBy(world, item), declared);
}

export function createAbsenceBackend() {
  return {
    /** Retourne `false` si la requête n'est pas une absence. */
    async handle(request, url, session, send, response) {
      const { world, persona } = session;
      const me = { id: persona.user.id, displayName: persona.user.displayName };
      const [root, id, sub] = url.pathname.replace(/^\/api\/v1/, "").split("/").filter(Boolean);
      const { method } = request;
      const fail = (status, code) => send(response, status, { title: code, status, code }, "application/problem+json");
      const read = async () => {
        const chunks = [];
        for await (const chunk of request) chunks.push(chunk);
        return Buffer.concat(chunks).toString();
      };
      const body = async () => JSON.parse((await read()) || "{}");
      const file = () => {
        response.writeHead(200, { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" });
        response.end(PDF);
      };
      const page = items => {
        const [size, number] = [Number(url.searchParams.get("size") ?? 20), Number(url.searchParams.get("page") ?? 0)];
        return send(response, 200, { items: items.slice(number * size, (number + 1) * size), page: number, size, totalItems: items.length });
      };
      const once = (key, run) => {
        const header = request.headers["idempotency-key"];
        if (!header) return fail(400, "VALIDATION_FAILED");
        const replayId = `${me.id}:${key}:${header}`;
        const answer = world.replay.get(replayId) ?? run();
        if (answer.status < 400) world.replay.set(replayId, { status: answer.status, body: structuredClone(answer.body) });
        return answer.status < 400 ? send(response, answer.status, answer.body) : fail(answer.status, answer.body.code);
      };
      const refused = (status, code) => ({ status, body: { code } });
      const isPeriod = input => Date.parse(input.endsAt) > Date.parse(input.startsAt) && typeof input.reason === "string" && Boolean(input.reason.trim());

      // --- Plages habituelles de l'élève (décision 6)
      const slotsOf = studentId => ({ slots: world.studentAvailability.get(studentId) ?? [] });
      if (root === "me" && id === "availability") {
        if (method === "GET") return send(response, 200, slotsOf(me.id));
        const { slots } = await body();
        if (!Array.isArray(slots) || !slots.every(slot => slot.startsAt < slot.endsAt)) return fail(400, "VALIDATION_FAILED");
        world.studentAvailability.set(me.id, slots.map(({ day, startsAt, endsAt }) => ({ day, startsAt, endsAt })));
        return send(response, 200, slotsOf(me.id));
      }
      if (root === "enrollments" && sub === "availability") return send(response, 200, slotsOf(world.enrollments.get(id).student.id));

      // --- Absence de l'élève
      if (root === "lessons" && sub === "absence-reports" && method === "POST") {
        const { reason } = await body();
        return once(`absence:${id}`, () => {
          const lesson = world.lessons.find(item => item.id === id);
          if (lesson.status === "PLANNED" && Date.parse(lesson.startsAt) <= Date.now()) return refused(409, "LESSON_ALREADY_STARTED");
          if (lesson.status !== "PLANNED") return refused(409, "LESSON_NOT_PLANNED");
          if (typeof reason !== "string" || reason.trim().length < 3) return refused(400, "VALIDATION_FAILED");
          const report = recordAbsence(world, lesson, { by: me, reason: reason.trim() });
          tell.absenceReported(world, lesson);
          return { status: 201, body: absenceView(world, report) };
        });
      }
      if (root === "lessons" && sub === "absence") {
        const report = [...world.absences.values()].find(item => item.lessonId === id);
        return report ? send(response, 200, absenceView(world, report)) : fail(404, "NOT_FOUND");
      }
      if (root === "sites" && sub === "absence-reports") {
        const wanted = url.searchParams.get("status");
        return page([...world.absences.values()].filter(item => item.siteId === id && (!wanted || item.status === wanted)).sort((a, b) => b.reportedAt.localeCompare(a.reportedAt)).map(item => absenceView(world, item)));
      }
      if (root === "absence-reports") {
        const report = world.absences.get(id);
        if (sub === "document") return report.justificationProvided ? file() : fail(404, "NOT_FOUND");
        if (sub === "documents") {
          await read();
          if (!report.justificationDeadline || Date.parse(report.justificationDeadline) < Date.now()) return fail(422, "JUSTIFICATION_DEADLINE_PASSED");
          addJustification(world, report);
          tell.justificationSubmitted(world, report, world.lessons.find(item => item.id === report.lessonId));
          return send(response, 200, absenceView(world, report));
        }
        if (sub === "restitution") {
          const { reason } = await body();
          if (typeof reason !== "string" || reason.trim().length < 3) return fail(400, "VALIDATION_FAILED");
          const lesson = world.lessons.find(item => item.id === report.lessonId);
          if (restore(world, report, lesson, { origin: "MANAGER", reason: reason.trim(), restoredBy: me }) === 0) return fail(409, "NOTHING_TO_RESTORE");
          tell.minutesRestored(world, report, lesson);
          return send(response, 200, absenceView(world, report));
        }
        return false;
      }

      // --- Absence du moniteur
      if (root === "me" && id === "absence-requests") {
        if (method === "GET") return page(absencesOf(world).filter(item => item.resourceId === me.id).sort((a, b) => b.startsAt.localeCompare(a.startsAt)).map(item => instructorAbsenceView(world, item)));
        const input = await body();
        return once("absence-request", () => {
          if (!isPeriod(input)) return refused(400, "VALIDATION_FAILED");
          const item = addInstructorAbsence(world, { ...input, instructor: me, by: me, reason: input.reason.trim(), status: "PENDING" });
          tell.instructorAbsenceRequested(world, item);
          return { status: 201, body: instructorAbsenceView(world, item) };
        });
      }
      if (root === "instructors" && sub === "unavailabilities") {
        const input = await body();
        if (!isPeriod(input)) return fail(400, "VALIDATION_FAILED");
        const item = addInstructorAbsence(world, { ...input, instructor: { id, displayName: world.users.get(id) }, by: me, reason: input.reason.trim(), status: "ACCEPTED" });
        announce(world, item, true);
        const { startsAt, endsAt, reason, impactedLessons } = instructorAbsenceView(world, item);
        return send(response, 201, { id: item.id, startsAt, endsAt, reason, impactedLessons });
      }
      if (root === "sites" && sub === "instructor-absences") {
        const [instructorId, status] = [url.searchParams.get("instructorId"), url.searchParams.get("status")];
        const found = absencesOf(world).filter(item => item.siteIds.includes(id) && (!instructorId || item.resourceId === instructorId) && (!status || item.status === status));
        const waiting = item => Number(item.status !== "PENDING");
        return page(found.sort((a, b) => waiting(a) - waiting(b) || b.startsAt.localeCompare(a.startsAt)).map(item => instructorAbsenceView(world, item)));
      }
      if (root === "instructor-absences") {
        const item = world.unavailabilities.get(id);
        if (sub === "document") return item.justificationProvided ? file() : fail(404, "NOT_FOUND");
        if (sub === "documents") {
          await read();
          item.justificationProvided = true;
          return send(response, 200, instructorAbsenceView(world, item));
        }
        const { decision, reason } = await body();
        if (!["ACCEPT", "REFUSE"].includes(decision)) return fail(400, "VALIDATION_FAILED");
        if (item.status !== "PENDING") return fail(409, "INVALID_STATUS_TRANSITION");
        Object.assign(item, { status: decision === "ACCEPT" ? "ACCEPTED" : "REFUSED", decidedBy: me, decidedAt: iso(Date.now()), ...(reason?.trim() ? { decisionReason: reason.trim() } : {}) });
        if (decision === "ACCEPT") announce(world, item, false);
        else tell.instructorAbsenceRefused(world, item);
        return send(response, 200, instructorAbsenceView(world, item));
      }
      return false;
    }
  };
}
