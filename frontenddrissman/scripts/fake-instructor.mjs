// Faux backend du moniteur (développement et tests seulement) : ses élèves, ses séances, leur exécution et les notes.
import { randomUUID } from "node:crypto";

const iso = value => new Date(value).toISOString();
const money = amount => ({ amount, currency: "XAF" });
const SITE = "00000000-0000-4000-9000-000000000001";

export function createInstructorBackend(enrollmentBackend) {
  const seeded = new Set();
  const evaluations = new Map(); // jeton -> évaluations

  function seed(token) {
    if (seeded.has(token)) return;
    seeded.add(token);
    const state = enrollmentBackend.stateOf(token);
    state.seeded = true;
    const instructor = { id: "00000000-0000-4000-8000-0000000000ff", displayName: "Moniteur de test" };
    const students = ["Élève Fictif Un", "Élève Fictif Deux", "Élève Fictif Trois"].map(name => {
      const id = randomUUID();
      const quoteId = randomUUID();
      const student = { id: randomUUID(), displayName: name };
      state.quotes.set(quoteId, { id: quoteId, theoryMinutes: 1800, practicalMinutes: 1200, total: money(150000), installments: [] });
      state.enrollments.set(id, { id, student, organizationId: randomUUID(), siteId: SITE, offerVersionId: randomUUID(), quoteId, licenceCategory: "B", status: "ACTIVE", fileStatus: "COMPLETE", createdAt: iso(Date.now()), documents: [], payments: [], account: null });
      return { id, student };
    });
    // Aujourd'hui (heures de Douala = UTC+1) puis les jours suivants.
    const at = (days, hour) => {
      const date = new Date(Date.now() + 3_600_000 + days * 86_400_000);
      date.setUTCHours(hour - 1, 0, 0, 0);
      return date.getTime();
    };
    [[0, 8, 0, "Devant l’auto-école"], [0, 10, 1, "Carrefour Bastos"], [0, 14, 2, "Gare de Mvan"], [1, 9, 0, "Devant l’auto-école"], [2, 9, 1, "Carrefour Bastos"]].forEach(([days, hour, index, meetingPoint]) => {
      const start = at(days, hour);
      state.lessons.push({ id: randomUUID(), enrollmentId: students[index].id, siteId: SITE, student: students[index].student, instructor, vehicle: { id: randomUUID(), registration: "LT-123-AB" }, startsAt: iso(start), endsAt: iso(start + 3_600_000), durationMinutes: 60, meetingPoint, status: "PLANNED", version: 1 });
    });
  }

  /** Retourne `true` si la requête a été traitée. */
  async function handle(request, url, token, send, response) {
    seed(token);
    const state = enrollmentBackend.stateOf(token);
    const parts = url.pathname.replace(/^\/api\/v1/, "").split("/").filter(Boolean);
    const [root, id, sub] = parts;
    const list = evaluations.get(token) ?? [];
    evaluations.set(token, list);
    const problem = (status, code) => send(response, status, { title: code, status, code }, "application/problem+json");

    if (root === "enrollments" && sub === "evaluations" && request.method === "GET") {
      const found = list.filter(item => item.enrollmentId === id).map(item => item.evaluation).reverse();
      send(response, 200, { items: found, page: 0, size: 50, totalItems: found.length });
      return true;
    }
    if (root !== "lessons" || !sub || request.method !== "POST" || !["start", "completion", "no-show", "evaluation"].includes(sub)) return false;
    const lesson = state.lessons.find(item => item.id === id);
    if (!lesson) return false;
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const input = JSON.parse(Buffer.concat(chunks).toString() || "{}");
    if (!request.headers["idempotency-key"]) return problem(400, "VALIDATION_FAILED"), true;

    if (sub === "evaluation") {
      if (list.some(item => item.evaluation.lessonId === lesson.id)) return problem(409, "INVALID_STATUS_TRANSITION"), true;
      const total = input.vehicleKnowledge + input.traffic + input.parking;
      const evaluation = { id: randomUUID(), lessonId: lesson.id, versionNumber: 1, vehicleKnowledge: input.vehicleKnowledge, traffic: input.traffic, parking: input.parking, total, thresholdsMet: total >= 12 && input.vehicleKnowledge >= 2.5 && input.traffic >= 4 && input.parking >= 3.5, ...(input.observations ? { observations: input.observations } : {}), evaluatedAt: iso(Date.now()) };
      list.push({ enrollmentId: lesson.enrollmentId, evaluation });
      send(response, 201, evaluation);
      return true;
    }
    const [from, to] = { start: ["PLANNED", "IN_PROGRESS"], completion: ["IN_PROGRESS", "COMPLETED"], "no-show": ["PLANNED", "ABSENT"] }[sub];
    if (lesson.status !== from) return problem(409, "INVALID_STATUS_TRANSITION"), true;
    lesson.status = to;
    send(response, 200, lesson);
    return true;
  }

  return { handle, seed };
}
