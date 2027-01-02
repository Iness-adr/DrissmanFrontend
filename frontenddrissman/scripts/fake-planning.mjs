// Règles de planification et de quota du faux backend (développement et tests seulement).
// Une seule source pour planifier, replanifier et chercher un créneau : RM-006, RM-007, RM-008, EF-GER-008 et 009.
import { randomUUID } from "node:crypto";

const MINUTE = 60_000;
const DAY = 86_400_000;
const STEP = 30 * MINUTE;
const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
/** Plage de travail d'un moniteur qui n'a pas encore saisi ses disponibilités. */
const DEFAULT_HOURS = { startsAt: "08:00", endsAt: "18:00" };
const iso = value => new Date(value).toISOString();

// --- Quotas : un solde se calcule à partir des écritures, il ne se modifie jamais directement (RM-006)
export function record(world, enrollmentId, type, training, minutes, lessonId, createdAt = Date.now()) {
  if (minutes > 0) world.movements.push({ enrollmentId, id: randomUUID(), type, training, minutes, ...(lessonId ? { lessonId } : {}), createdAt: iso(createdAt) });
}

/** Crédite les heures achetées, à l'activation. */
export function creditQuotas(world, enrollment, when = Date.now()) {
  const quote = world.quotes.get(enrollment.quoteId);
  record(world, enrollment.id, "CREDIT", "THEORY", quote.theoryMinutes, undefined, when);
  record(world, enrollment.id, "CREDIT", "PRACTICE", quote.practicalMinutes, undefined, when);
}

export function quotasOf(world, enrollmentId) {
  const movements = world.movements.filter(item => item.enrollmentId === enrollmentId);
  const total = (type, training) => movements.filter(item => item.type === type && item.training === training).reduce((sum, item) => sum + item.minutes, 0);
  const lessons = (...statuses) => world.lessons.filter(item => item.enrollmentId === enrollmentId && statuses.includes(item.status)).reduce((sum, item) => sum + item.durationMinutes, 0);
  const balance = (training, planned, completed, cancelled) => ({
    purchasedMinutes: total("CREDIT", training), plannedMinutes: planned, completedMinutes: completed, cancelledMinutes: cancelled,
    remainingMinutes: Math.max(0, total("CREDIT", training) + total("RESTITUTION", training) - total("DEBIT", training) - planned)
  });
  return {
    // Les séances du contrat sont pratiques : elles ne touchent pas les heures de code.
    theory: balance("THEORY", 0, 0, 0),
    practice: balance("PRACTICE", lessons("PLANNED", "IN_PROGRESS"), lessons("COMPLETED"), lessons("CANCELLED")),
    movements: movements.map(item => ({ ...item, enrollmentId: undefined }))
  };
}

/** Décompte une séance : entière si elle a eu lieu ou si l'élève n'est pas venu, selon l'offre si l'élève a prévenu. Retourne les minutes décomptées. */
export function debitLesson(world, lesson, when = Date.now()) {
  const enrollment = world.enrollments.get(lesson.enrollmentId);
  const offer = [...world.offers, ...world.offerHistory].find(item => item.offerVersionId === enrollment.offerVersionId);
  const share = ["REPORTED_IN_TIME", "LATE_CANCELLATION"].includes(lesson.absenceType) ? (offer?.lateCancellationDeductionPercent ?? 100) : 100;
  const minutes = Math.round((lesson.durationMinutes * share) / 100);
  record(world, enrollment.id, "DEBIT", "PRACTICE", minutes, lesson.id, when);
  return minutes;
}

/** Rend les minutes décomptées pour une séance ; retourne le nombre de minutes rendues. */
export function restoreLesson(world, lesson) {
  const sum = type => world.movements.filter(item => item.lessonId === lesson.id && item.type === type).reduce((total, item) => total + item.minutes, 0);
  const minutes = sum("DEBIT") - sum("RESTITUTION");
  record(world, lesson.enrollmentId, "RESTITUTION", "PRACTICE", minutes, lesson.id);
  return minutes;
}

// --- Planning
const overlaps = (a, b) => Date.parse(a.startsAt) < Date.parse(b.endsAt) && Date.parse(b.startsAt) < Date.parse(a.endsAt);

const inForce = item => !item.status || item.status === "ACCEPTED";

/** Ressources prises sur le créneau : autre séance, maintenance ou absence déclarée. */
function conflictsOf(world, { studentId, instructorId, vehicleId, startsAt, endsAt }, ignoredLesson) {
  const found = [];
  const add = (resource, resourceId, { startsAt: from, endsAt: to }) => {
    if (!found.some(item => item.resource === resource && item.startsAt === from)) found.push({ resource, resourceId, startsAt: from, endsAt: to });
  };
  for (const lesson of world.lessons) {
    if (lesson.id === ignoredLesson || !["PLANNED", "IN_PROGRESS"].includes(lesson.status) || !overlaps(lesson, { startsAt, endsAt })) continue;
    if (lesson.student.id === studentId) add("STUDENT", studentId, lesson);
    if (lesson.instructor.id === instructorId) add("INSTRUCTOR", instructorId, lesson);
    if (lesson.vehicle.id === vehicleId) add("VEHICLE", vehicleId, lesson);
  }
  for (const item of world.unavailabilities.values()) {
    // Une demande d'absence en attente, refusée ou annulée ne bloque pas le planning.
    if (!inForce(item) || !overlaps(item, { startsAt, endsAt })) continue;
    if (item.resourceId === instructorId) add("INSTRUCTOR", instructorId, item);
    if (item.resourceId === vehicleId) add("VEHICLE", vehicleId, item);
  }
  return found;
}

const dayOf = start => DAYS[new Date(start + 60 * MINUTE).getUTCDay()]; // jour à Douala

/** Le créneau tient-il dans une des plages ? Une plage sans jour vaut pour tous les jours. */
function fits(slots, start, end) {
  const [from, to] = [start, end].map(value => iso(value + 60 * MINUTE)); // heure de Douala
  if (from.slice(0, 10) !== to.slice(0, 10)) return false;
  return slots.some(slot => (!slot.day || slot.day === dayOf(start)) && slot.startsAt <= from.slice(11, 16) && to.slice(11, 16) <= slot.endsAt);
}
const instructorSlots = (world, instructorId, siteId) => world.availability.get(instructorId)?.find(item => item.siteId === siteId)?.slots;
/** Sans plage déclarée, l'élève est considéré comme disponible (décision 6). */
const studentFree = (world, studentId, start, end) => !world.studentAvailability.get(studentId)?.length || fits(world.studentAvailability.get(studentId), start, end);

/** Avertissements avant de planifier : aucun n'empêche la planification (décisions 1 et 6, P-02). */
export function warningsOf(world, siteId, { studentId, instructorId, startsAt, endsAt }) {
  const [start, end] = [Date.parse(startsAt), Date.parse(endsAt)];
  const hours = instructorSlots(world, instructorId, siteId);
  return [
    ...(dayOf(start) === "SUNDAY" ? ["SUNDAY"] : []),
    ...(studentFree(world, studentId, start, end) ? [] : ["OUTSIDE_STUDENT_HOURS"]),
    // Le dimanche a déjà son avertissement.
    ...(hours && dayOf(start) !== "SUNDAY" && !fits(hours, start, end) ? ["OUTSIDE_INSTRUCTOR_HOURS"] : []),
    ...([...world.unavailabilities.values()].some(item => item.resourceId === instructorId && item.status === "PENDING" && overlaps(item, { startsAt, endsAt })) ? ["INSTRUCTOR_REQUEST_PENDING"] : [])
  ];
}

const qualified = (world, siteId, category) => world.assignments.filter(item => item.siteId === siteId && item.role === "MONITEUR" && !item.revokedAt && item.licenceCategories?.includes(category));
const compatible = (world, siteId, category) => world.vehicles.filter(item => item.siteId === siteId && item.licenceCategories.includes(category));

/** Créneaux proposés, sans chevauchement entre eux : jamais le dimanche (P-02), et dans les plages du moniteur et de l'élève. */
function freeSlots(world, { enrollment, siteId, from, to, length, instructorId, vehicleId, limit, ignoredLesson }) {
  const instructors = qualified(world, siteId, enrollment.licenceCategory).filter(item => !instructorId || item.user.id === instructorId);
  const vehicles = compatible(world, siteId, enrollment.licenceCategory).filter(item => !vehicleId || item.id === vehicleId);
  const slots = [];
  for (let start = from; start + length <= to && slots.length < limit; ) {
    const [startsAt, endsAt] = [iso(start), iso(start + length)];
    const open = start > Date.now() && dayOf(start) !== "SUNDAY" && studentFree(world, enrollment.student.id, start, start + length);
    const pair = open ? instructors.filter(item => fits(instructorSlots(world, item.user.id, siteId) ?? [DEFAULT_HOURS], start, start + length)).flatMap(item => vehicles.map(vehicle => ({ instructor: item.user, vehicle }))) : [];
    const free = pair.find(({ instructor, vehicle }) => conflictsOf(world, { studentId: enrollment.student.id, instructorId: instructor.id, vehicleId: vehicle.id, startsAt, endsAt }, ignoredLesson).length === 0);
    if (free) slots.push({ startsAt, endsAt, instructor: free.instructor, vehicleId: free.vehicle.id });
    start += free ? Math.max(length, STEP) : STEP;
  }
  return slots;
}

/** Recherche demandée par le gérant (EF-GER-008). `null` si la demande est mal formée. */
export function searchSlots(world, siteId, query) {
  const enrollment = world.enrollments.get(query.get("enrollmentId"));
  const [from, to, minutes] = [Date.parse(query.get("from")), Date.parse(query.get("to")), Number(query.get("durationMinutes"))];
  if (enrollment?.siteId !== siteId || Number.isNaN(from) || Number.isNaN(to) || !(minutes > 0)) return null;
  if (enrollment.status !== "ACTIVE" || minutes > quotasOf(world, enrollment.id).practice.remainingMinutes) return [];
  return freeSlots(world, { enrollment, siteId, from, to: Math.min(to, from + 31 * DAY), length: minutes * MINUTE, instructorId: query.get("instructorId"), vehicleId: query.get("vehicleId"), limit: 12 });
}

/**
 * Vérifie une réservation. Retourne `{ status, code, ... }` si elle est refusée, sinon `{ enrollment, instructor, vehicle }`.
 * Appelée sans attente entre la vérification et l'écriture : de deux demandes simultanées, une seule passe.
 */
export function checkLesson(world, siteId, input, lesson) {
  const enrollment = world.enrollments.get(lesson?.enrollmentId ?? input.enrollmentId);
  const [start, end] = [Date.parse(input.startsAt), Date.parse(input.endsAt)];
  if (!(end > start)) return { status: 400, code: "VALIDATION_FAILED" };
  if (enrollment?.siteId !== siteId) return { status: 404, code: "NOT_FOUND" };
  if (enrollment.status !== "ACTIVE") return { status: 422, code: "ENROLLMENT_NOT_ACTIVE" };
  const instructor = qualified(world, siteId, enrollment.licenceCategory).find(item => item.user.id === input.instructorId)?.user;
  if (!instructor) return { status: 422, code: "INSTRUCTOR_NOT_QUALIFIED" };
  const vehicle = compatible(world, siteId, enrollment.licenceCategory).find(item => item.id === input.vehicleId);
  if (!vehicle) return { status: 422, code: "VEHICLE_NOT_COMPATIBLE" };
  // La séance déplacée est déjà comptée dans les heures planifiées.
  const remaining = quotasOf(world, enrollment.id).practice.remainingMinutes + (lesson?.durationMinutes ?? 0);
  if ((end - start) / MINUTE > remaining) return { status: 422, code: "INSUFFICIENT_QUOTA" };
  const conflicts = conflictsOf(world, { studentId: enrollment.student.id, instructorId: instructor.id, vehicleId: vehicle.id, startsAt: iso(start), endsAt: iso(end) }, lesson?.id);
  if (conflicts.length === 0) return { enrollment, instructor, vehicle };
  const search = { enrollment, siteId, from: start, to: start + 7 * DAY, length: end - start, limit: 3, ignoredLesson: lesson?.id };
  // D'abord avec le même moniteur et le même véhicule ; à défaut, avec d'autres.
  const same = freeSlots(world, { ...search, instructorId: instructor.id, vehicleId: vehicle.id });
  return { status: 409, code: "SCHEDULE_CONFLICT", conflicts, alternatives: same.length > 0 ? same : freeSlots(world, search) };
}

/** Séances planifiées touchées par l'absence d'un moniteur ou l'arrêt d'un véhicule. */
export const impactedBy = (world, { resourceId, startsAt, endsAt }) =>
  world.lessons.filter(lesson => lesson.status === "PLANNED" && [lesson.instructor.id, lesson.vehicle.id].includes(resourceId) && overlaps(lesson, { startsAt, endsAt })).sort((a, b) => a.startsAt.localeCompare(b.startsAt));

/** Une indisponibilité avec les séances planifiées qu'elle touche, recalculées à chaque lecture. */
function withImpact(world, { id, resourceId, startsAt, endsAt, reason }) {
  return { id, startsAt, endsAt, reason, impactedLessons: impactedBy(world, { resourceId, startsAt, endsAt }) };
}

/** Indisponibilités d'un véhicule, de la plus proche à la plus lointaine ; `from` écarte celles qui sont terminées. */
export const unavailabilitiesOf = (world, resourceId, from) =>
  [...world.unavailabilities.values()].filter(item => item.resourceId === resourceId && (!from || Date.parse(item.endsAt) > Date.parse(from))).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map(item => withImpact(world, item));

/** Enregistre l'indisponibilité d'un véhicule et signale les séances planifiées touchées (EF-GER-012). */
export function declareUnavailability(world, resourceId, siteIds, { startsAt, endsAt, reason }) {
  const item = { id: randomUUID(), resourceId, siteIds, startsAt: iso(startsAt), endsAt: iso(endsAt), reason };
  world.unavailabilities.set(item.id, item);
  return withImpact(world, item);
}
