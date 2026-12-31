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
  lessonPlanned: (world, lesson, at) => notify(world, [lesson.student.id, lesson.instructor.id], "Séance planifiée", `Conduite ${when(lesson.startsAt)}, ${lesson.meetingPoint}.`, at),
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
  /** L'élève prévient son moniteur ; un moniteur absent prévient l'élève et le gérant, qui doit réorganiser la séance. */
  absenceReported: (world, lesson, reporterId) =>
    reporterId === lesson.student.id
      ? notify(world, [lesson.instructor.id], "Élève absent(e)", `${lesson.student.displayName} ne viendra pas à la séance prévue ${when(lesson.startsAt)}.`)
      : notify(world, [lesson.student.id, ...staffOf(world, lesson.siteId, "GERANT")], "Moniteur absent", `${lesson.instructor.displayName} n’assurera pas la séance prévue ${when(lesson.startsAt)}.`),
  justificationSubmitted: (world, { siteId, reportedBy }, at) => notify(world, staffOf(world, siteId, "SECRETAIRE"), "Justificatif à examiner", `${reportedBy.displayName} a déposé un justificatif d’absence.`, at),
  justificationDecided: (world, { status, reportedBy, restoredMinutes }, reason) => notify(world, [reportedBy.id], ...(status === "JUSTIFIED" ? ["Absence justifiée", `Votre justificatif est accepté : ${restoredMinutes} minutes rendues.`] : ["Justificatif refusé", reason])),
  // Auto-écoles
  applicationReceived: (world, { tradeName, legalName }, at) => notify(world, admins(world), "Demande d’intégration", `${tradeName ?? legalName} attend une décision.`, at),
  applicationDecided: (world, { owner, tradeName, legalName }, decision, reason) => notify(world, [owner], { APPROVE: "Auto-école validée", REJECT: "Demande rejetée", SUSPEND: "Auto-école suspendue", REACTIVATE: "Auto-école réactivée", DEACTIVATE: "Auto-école désactivée" }[decision], `${tradeName ?? legalName}${reason ? ` : ${reason}` : "."}`)
};
