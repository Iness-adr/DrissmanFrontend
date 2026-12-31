// Faux backend du moniteur (développement et tests seulement) : ses élèves, déroulement des séances et notes.
import { randomUUID } from "node:crypto";
import { iso } from "./fake-finance.mjs";
import { tell } from "./fake-notifications.mjs";
import { debitLesson } from "./fake-planning.mjs";

export function createInstructorBackend() {
  /** Retourne `true` si la requête a été traitée. */
  async function handle(request, url, session, send, response) {
    const state = session.world;
    const parts = url.pathname.replace(/^\/api\/v1/, "").split("/").filter(Boolean);
    const [root, id, sub] = parts;
    const list = state.evaluations;
    const problem = (status, code) => send(response, status, { title: code, status, code }, "application/problem+json");

    // Ses élèves : ceux de toutes ses séances, passées et à venir (décision 4).
    if (root === "me" && id === "students") {
      const me = session.persona.user.id;
      const students = [...state.enrollments.values()]
        .map(enrollment => ({ enrollment, lessons: state.lessons.filter(item => item.enrollmentId === enrollment.id && item.instructor.id === me) }))
        .filter(({ lessons }) => lessons.length > 0)
        .map(({ enrollment, lessons }) => {
          const done = lessons.filter(item => item.status === "COMPLETED").map(item => item.startsAt).sort();
          const next = lessons.filter(item => item.status === "PLANNED" && Date.parse(item.endsAt) > Date.now()).map(item => item.startsAt).sort();
          return { enrollmentId: enrollment.id, student: enrollment.student, licenceCategory: enrollment.licenceCategory, ...(done.length ? { lastLessonAt: done.at(-1) } : {}), ...(next.length ? { nextLessonAt: next[0] } : {}) };
        })
        .sort((a, b) => a.student.displayName.localeCompare(b.student.displayName, "fr"));
      const size = Number(url.searchParams.get("size") ?? 20);
      const number = Number(url.searchParams.get("page") ?? 0);
      return send(response, 200, { items: students.slice(number * size, (number + 1) * size), page: number, size, totalItems: students.length }), true;
    }

    if (root !== "lessons" || !sub || request.method !== "POST" || !["start", "completion", "no-show", "evaluation"].includes(sub)) return false;
    const lesson = state.lessons.find(item => item.id === id);
    if (!lesson) return false;
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const input = JSON.parse(Buffer.concat(chunks).toString() || "{}");
    const key = request.headers["idempotency-key"];
    if (!key) return problem(400, "VALIDATION_FAILED"), true;
    // Un envoi répété reçoit la première réponse : les minutes ne sont décomptées qu'une fois.
    const replayId = `${session.persona.user.id}:${sub}:${id}:${key}`;
    const known = state.replay.get(replayId);
    if (known) return send(response, known.status, known.body), true;
    const done = (status, body) => {
      state.replay.set(replayId, { status, body: structuredClone(body) });
      send(response, status, body);
      return true;
    };

    if (sub === "evaluation") {
      // Notes saisies pendant la séance. Après la clôture : comportement conservé, question N-08 ouverte.
      if (!["IN_PROGRESS", "COMPLETED"].includes(lesson.status)) return problem(409, "LESSON_NOT_STARTED"), true;
      if (list.some(item => item.evaluation.lessonId === lesson.id)) return problem(409, "EVALUATION_ALREADY_EXISTS"), true;
      const valid = (value, max) => typeof value === "number" && value >= 0 && value <= max;
      if (!valid(input.vehicleKnowledge, 6) || !valid(input.traffic, 8) || !valid(input.parking, 6)) return problem(400, "VALIDATION_FAILED"), true;
      const total = input.vehicleKnowledge + input.traffic + input.parking;
      const evaluation = { id: randomUUID(), lessonId: lesson.id, versionNumber: 1, vehicleKnowledge: input.vehicleKnowledge, traffic: input.traffic, parking: input.parking, total, thresholdsMet: total >= 12, ...(input.observations ? { observations: input.observations } : {}), evaluatedAt: iso(Date.now()) };
      list.push({ enrollmentId: lesson.enrollmentId, evaluation });
      tell.lessonEvaluated(state, lesson);
      return done(201, evaluation);
    }
    const [from, to] = { start: ["PLANNED", "IN_PROGRESS"], completion: ["IN_PROGRESS", "COMPLETED"], "no-show": ["PLANNED", "ABSENT"] }[sub];
    if (lesson.status !== from) return problem(409, "INVALID_STATUS_TRANSITION"), true;
    Object.assign(lesson, { status: to, version: lesson.version + 1 });
    if (sub === "no-show") {
      lesson.absenceType = "NO_SHOW";
      // Le gérant et la secrétaire retrouvent le constat dans les absences du site.
      const report = { id: randomUUID(), siteId: lesson.siteId, lessonId: lesson.id, reportedBy: lesson.instructor, reason: `${lesson.student.displayName} ne s’est pas présenté(e).`, type: "NO_SHOW", reportedAt: iso(Date.now()), status: "RECORDED", restoredMinutes: 0 };
      state.absences.set(report.id, report);
      tell.noShow(state, lesson);
    }
    // Durée décomptée : celle prévue au planning (contrat, completeLesson).
    if (sub !== "start") debitLesson(state, lesson);
    return done(200, lesson);
  }

  return { handle };
}
