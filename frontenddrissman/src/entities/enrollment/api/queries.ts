// getEnrollment – ELV-003 ; listMyEnrollments – ELV-004 ; listEnrollmentDocuments – ELV-005 ; listDocumentRequirements – ELV-005
// Lectures faites par le serveur avec le jeton du cookie. Les écritures passent par le relais côté navigateur.
import { notFound } from "next/navigation";
import { z } from "zod";
import { ApiError, getEnrollment, listDocumentRequirements, listEnrollmentDocuments, listMyEnrollments, type LicenceCode } from "@/shared/api";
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
