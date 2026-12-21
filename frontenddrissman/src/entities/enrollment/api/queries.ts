// getEnrollment – ELV-003 ; listMyEnrollments – ELV-004 ; listEnrollmentDocuments – ELV-005 ; listDocumentRequirements – ELV-005
// Lectures faites par le serveur avec le jeton du cookie. Les écritures passent par le relais côté navigateur.
import { notFound } from "next/navigation";
import { z } from "zod";
import { ApiError, getEnrollment, listDocumentRequirements, listEnrollmentDocuments, listMyEnrollments, listSiteEnrollments, type EnrollmentStatus, type FileStatus, type LicenceCode } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getMyEnrollments(page: number) {
  return (await listMyEnrollments({ query: { page, size: 20, sort: "-createdAt" }, headers: await getAuthHeaders() })).data;
}

export async function getEnrollmentOr404(enrollmentId: string) {
  if (!z.guid().safeParse(enrollmentId).success) notFound();
  try {
    return (await getEnrollment({ path: { enrollmentId }, headers: await getAuthHeaders() })).data;
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "invalid" || error.kind === "forbidden")) notFound();
    throw error;
  }
}

export async function getEnrollmentDocuments(enrollmentId: string) {
  return (await listEnrollmentDocuments({ path: { enrollmentId }, headers: await getAuthHeaders() })).data;
}

export async function getRequiredDocuments(licenceCategory: LicenceCode) {
  const requirements = (await listDocumentRequirements({ query: { licenceCategory }, headers: await getAuthHeaders() })).data;
  return requirements.find(requirement => requirement.licenceCategory === licenceCategory)?.documents ?? [];
}

export type SiteEnrollmentFilters = { status?: EnrollmentStatus | undefined; fileStatus?: FileStatus | undefined };

/** File des dossiers d'un site : filtres, tri et pages sont faits par le serveur (`listSiteEnrollments` – SEC-001). */
export async function getSiteEnrollments(siteId: string, filters: SiteEnrollmentFilters, page: number, size: number) {
  const query = { page, size, sort: "-createdAt", ...(filters.status ? { status: filters.status } : {}), ...(filters.fileStatus ? { fileStatus: filters.fileStatus } : {}) };
  return (await listSiteEnrollments({ path: { siteId }, query, headers: await getAuthHeaders() })).data;
}

/** Compteur tiré de la liste elle-même (`totalItems`), décision 7 : aucun endpoint de statistiques. */
export async function countSiteEnrollments(siteId: string, filters: SiteEnrollmentFilters): Promise<number> {
  return (await getSiteEnrollments(siteId, filters, 0, 1)).totalItems;
}
