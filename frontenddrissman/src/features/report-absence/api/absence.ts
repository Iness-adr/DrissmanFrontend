// reportAbsence – ELV-015 ; uploadJustification – ELV-015
// Le serveur applique la règle : retenue de l'offre, puis heures rendues si l'élève a prévenu 24 h avant et justifie son absence.
import { idempotencyHeaders, reportAbsence, uploadJustification } from "@/shared/api";
import type { IdempotencyIntent } from "@/shared/lib";

export async function reportLessonAbsence(lessonId: string, reason: string, intent: IdempotencyIntent) {
  return (await reportAbsence({ path: { lessonId }, body: { reason }, headers: idempotencyHeaders(intent) })).data;
}

export async function sendJustification(absenceReportId: string, file: File) {
  return (await uploadJustification({ path: { absenceReportId }, body: { file } })).data;
}
