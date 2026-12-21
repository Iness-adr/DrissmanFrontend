// listAbsenceReports – GER-010 SEC-003. Lecture réservée au serveur.
import { listAbsenceReports, type AbsenceReport } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getSiteAbsences(siteId: string, status: AbsenceReport["status"], page: number, size: number) {
  return (await listAbsenceReports({ path: { siteId }, query: { status, page, size, sort: "-reportedAt" }, headers: await getAuthHeaders() })).data;
}
