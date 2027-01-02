// Notifications du faux backend (développement et tests seulement) : une action d'un profil prévient les personnes concernées.
// Imposées par le cahier des charges : pièce rejetée → élève (EF-SEC-003), dossier complet → gérant (EF-SEC-004),
// absence constatée → gérant (EF-MON-005). Les autres rendent visible le passage d'un profil à l'autre.
import { randomUUID } from "node:crypto";

const DOCUMENTS = { IDENTITY_DOCUMENT: "Pièce d’identité", MEDICAL_CERTIFICATE: "Certificat médical", PHOTO: "Photo d’identité", OTHER: "Autre pièce" };
/** Jour et heure de Douala (UTC+1). */
const when = value => {
  const text = new Date(Date.parse(value) + 3_600_000).toISOString();
  return `le ${text.slice(8, 10)}/${text.slice(5, 7)}/${text.slice(0, 4)} à ${text.slice(11, 16)}`;
};
const amount = payment => `${payment.amount.amount.toLocaleString("fr-FR")} FCFA`;

export function notify(world, userIds, title, body, at = Date.now()) {
  for (const id of new Set(userIds.filter(Boolean))) {
    if (!world.notifications.has(id)) world.notifications.set(id, []);
    world.notifications.get(id).push({ id: randomUUID(), title, body, createdAt: new Date(at).toISOString() });
  }
}

const staffOf = (world, siteId, role) => world.assignments.filter(item => item.siteId === siteId && item.role === role && !item.revokedAt).map(item => item.user.id);
const admins = world => world.roles.filter(item => item.role === "SUPER_ADMIN" && !item.revokedAt).map(item => item.userId);

/** Les événements suivis. `at` sert aux données de départ. */
export const tell = {
  // Dossier et pièces
  fileSubmitted: (world, { siteId, student }, at) => notify(world, staffOf(world, siteId, "SECRETAIRE"), "Dossier à vérifier", `${student.displayName} a soumis son dossier.`, at),
  documentReplaced: (world, { siteId, student }, type, at) => notify(world, staffOf(world, siteId, "SECRETAIRE"), "Nouvelle pièce à vérifier", `${student.displayName} a déposé : ${DOCUMENTS[type]}.`, at),
  documentRejected: (world, { student }, document, at) => notify(world, [student.id], "Pièce refusée", `${DOCUMENTS[document.documentType]} : ${document.rejectionReason}`, at),
  fileIncomplete: (world, { student, fileDecisionReason }, at) => notify(world, [student.id], "Dossier incomplet", fileDecisionReason, at),
  fileComplete: (world, { siteId, student }, at) => notify(world, staffOf(world, siteId, "GERANT"), "Inscription à valider", `Dossier complet : ${student.displayName}.`, at),
  // Paiement et activation
  paymentSettled: (world, { student }, payment, at) => notify(world, [student.id], ...(payment.status === "SUCCEEDED" ? ["Paiement confirmé", `Nous avons reçu ${amount(payment)}.`] : ["Paiement refusé", `Le paiement de ${amount(payment)} n’a pas abouti.`]), at),
  enrollmentActivated: (world, { student, offerName }, at) => notify(world, [student.id], "Inscription active", `Votre formation « ${offerName} » peut commencer.`, at),
  enrollmentRefused: (world, { student, payments }, reason, at) => notify(world, [student.id], "Inscription refusée", `${reason}${payments.some(({ payment }) => payment.refund) ? " Un remboursement est demandé pour vous." : ""}`, at),
  // Séances
  lessonPlanned: (world, lesson, at) => notify(world, [lesson.student.id, lesson.instructor.id], "Séance planifiée", `Conduite ${when(lesson.startsAt)}${lesson.meetingPoint ? `, ${lesson.meetingPoint}` : ""}.`, at),
  lessonMoved: (world, lesson, before) => {
    notify(world, [lesson.student.id, lesson.instructor.id], "Séance déplacée", `La séance prévue ${when(before.startsAt)} a lieu ${when(lesson.startsAt)}.`);
    if (before.instructor.id !== lesson.instructor.id) notify(world, [before.instructor.id], "Séance confiée à un autre moniteur", `La séance prévue ${when(before.startsAt)} ne vous est plus affectée.`);
  },
  lessonCancelled: (world, lesson) => notify(world, [lesson.student.id, lesson.instructor.id], "Séance annulée", `La séance prévue ${when(lesson.startsAt)} est annulée.`),
  noShow: (world, lesson, at) => {
    notify(world, staffOf(world, lesson.siteId, "GERANT"), "Absence constatée", `${lesson.student.displayName} était absent(e) à la séance prévue ${when(lesson.startsAt)}.`, at);
    notify(world, [lesson.student.id], "Absence constatée", `Votre moniteur a constaté votre absence à la séance prévue ${when(lesson.startsAt)}.`, at);
  },
  lessonEvaluated: (world, lesson, at) => notify(world, [lesson.student.id], "Notes disponibles", `Les notes de la séance prévue ${when(lesson.startsAt)} sont disponibles.`, at),
  outsideStudentHours: (world, lesson) => notify(world, [lesson.student.id], "Séance hors de vos disponibilités", `La séance prévue ${when(lesson.startsAt)} est en dehors de vos plages habituelles. Si vous ne pouvez pas venir, signalez-le depuis votre planning.`),
  // Absences : le moniteur est prévenu sans l'explication de l'élève (P-13)
  absenceReported: (world, lesson) => notify(world, [lesson.instructor.id, ...staffOf(world, lesson.siteId, "GERANT")], "Élève absent(e)", `${lesson.student.displayName} ne viendra pas à la séance prévue ${when(lesson.startsAt)}.`),
  minutesRestored: (world, { restitution }, lesson) => notify(world, [lesson.student.id], "Heures rendues", `${restitution.minutes} minutes vous sont rendues pour la séance prévue ${when(lesson.startsAt)}. Motif : ${restitution.reason}`),
  instructorAbsenceRequested: (world, { instructor, siteIds, startsAt }, at) => notify(world, siteIds.flatMap(id => staffOf(world, id, "GERANT")), "Demande d’absence", `${instructor.displayName} demande une absence à partir du ${when(startsAt).slice(3)}.`, at),
  instructorAbsenceRefused: (world, { instructor, startsAt, decisionReason }) => notify(world, [instructor.id], "Absence refusée", `Votre demande à partir du ${when(startsAt).slice(3)} est refusée.${decisionReason ? ` Motif : ${decisionReason}` : ""}`),
  instructorAbsenceAccepted: (world, { instructor, siteIds, startsAt }, lessons, declared) => {
    const from = `à partir du ${when(startsAt).slice(3)}`;
    notify(world, [instructor.id], ...(declared ? ["Absence déclarée pour vous", `Le gérant a déclaré votre absence ${from}.`] : ["Absence acceptée", `Votre demande ${from} est acceptée.`]));
    notify(world, siteIds.flatMap(id => staffOf(world, id, "GERANT")), "Moniteur absent", `${instructor.displayName}, ${from}. Séances à réorganiser : ${lessons.length}.`);
    for (const lesson of lessons) notify(world, [lesson.student.id], "Séance à réorganiser", `Votre moniteur sera absent pour la séance prévue ${when(lesson.startsAt)}. L’auto-école vous informera de la suite.`);
  },
  instructorAbsenceCancelled: (world, { instructor, startsAt }) => notify(world, [instructor.id], "Absence annulée", `Votre absence à partir du ${when(startsAt).slice(3)} est annulée par le gérant.`),
  justificationSubmitted: (world, { siteId, restoredMinutes }, lesson, at) => {
    notify(world, staffOf(world, siteId, "GERANT"), "Justificatif d’absence reçu", `${lesson.student.displayName}, pour la séance prévue ${when(lesson.startsAt)}.`, at);
    if (restoredMinutes > 0) notify(world, [lesson.student.id], "Heures rendues", `${restoredMinutes} minutes vous sont rendues pour la séance prévue ${when(lesson.startsAt)}.`, at);
  },
  // Auto-écoles
  applicationReceived: (world, { tradeName, legalName }, at) => notify(world, admins(world), "Demande d’intégration", `${tradeName ?? legalName} attend une décision.`, at),
  applicationDecided: (world, { owner, tradeName, legalName }, decision, reason) => notify(world, [owner], { APPROVE: "Auto-école validée", REJECT: "Demande rejetée", SUSPEND: "Auto-école suspendue", REACTIVATE: "Auto-école réactivée", DEACTIVATE: "Auto-école désactivée" }[decision], `${tradeName ?? legalName}${reason ? ` : ${reason}` : "."}`)
};
