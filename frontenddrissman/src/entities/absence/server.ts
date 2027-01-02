// getLessonAbsence – ELV-015 ; listAbsenceReports – GER-010 ; listInstructorAbsences, listMyAbsenceRequests – GER-012. Lectures réservées au serveur.
import { ApiError, getLessonAbsence, listAbsenceReports, listInstructorAbsences, listMyAbsenceRequests, type InstructorAbsenceStatus, type Lesson } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getSiteAbsences(siteId: string, page: number, size: number) {
  return (await listAbsenceReports({ path: { siteId }, query: { page, size, sort: "-reportedAt" }, headers: await getAuthHeaders() })).data;
}

/** Absence de l'élève à cette séance, et possibilité de déposer encore un justificatif ; `null` s'il n'y en a pas. */
export async function getAbsenceOf(lesson: Lesson) {
  if (!lesson.absenceType) return null;
  try {
    // maquette-only : absent du contrat officiel
    const report = (await getLessonAbsence({ path: { lessonId: lesson.id }, headers: await getAuthHeaders() })).data;
    return { report, canJustify: Boolean(report.justificationDeadline && Date.parse(report.justificationDeadline) > Date.now()) };
  } catch (error) {
    if (error instanceof ApiError && error.kind === "not-found") return null;
    throw error;
  }
}

/** Absences des moniteurs du site : demandes à décider d'abord, puis l'historique. */
export async function getInstructorAbsences(siteId: string, filters: { instructorId?: string; status?: InstructorAbsenceStatus }, page: number, size: number) {
  // maquette-only : absent du contrat officiel
  return (await listInstructorAbsences({ path: { siteId }, query: { ...filters, page, size }, headers: await getAuthHeaders() })).data;
}

/** Demandes du moniteur connecté, et absences déclarées pour lui par le gérant. */
export async function getMyAbsences(page: number, size: number) {
  // maquette-only : absent du contrat officiel
  return (await listMyAbsenceRequests({ query: { page, size }, headers: await getAuthHeaders() })).data;
}
