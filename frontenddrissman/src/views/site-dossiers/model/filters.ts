import type { EnrollmentStatus, FileStatus } from "@/shared/api";

export const ENROLLMENT_STATUSES = ["DRAFT", "SUBMITTED", "ACTIVE", "REFUSED", "TERMINATED", "COMPLETED"] as const satisfies readonly EnrollmentStatus[];
export const FILE_STATUSES = ["PENDING", "UNDER_REVIEW", "INCOMPLETE", "COMPLETE", "REFUSED"] as const satisfies readonly FileStatus[];

export type DossierFilters = { status?: EnrollmentStatus; fileStatus?: FileStatus; q?: string; oldestFirst?: true };

/** Une valeur inconnue dans l'adresse est ignorée (pas de 400 pour un lien modifié à la main). */
export function parseFilters(params: { status?: string | undefined; fileStatus?: string | undefined; q?: string | undefined; tri?: string | undefined }): DossierFilters {
  const status = ENROLLMENT_STATUSES.find(value => value === params.status);
  const fileStatus = FILE_STATUSES.find(value => value === params.fileStatus);
  const q = params.q?.trim().slice(0, 80);
  return { ...(status ? { status } : {}), ...(fileStatus ? { fileStatus } : {}), ...(q ? { q } : {}), ...(params.tri === "anciens" ? { oldestFirst: true as const } : {}) };
}

export function dossiersHref(filters: DossierFilters, page: number): string {
  const { oldestFirst, ...rest } = filters;
  const query = new URLSearchParams({ ...rest, ...(oldestFirst ? { tri: "anciens" } : {}), ...(page > 0 ? { page: String(page) } : {}) }).toString();
  return query ? `/secretaire/dossiers?${query}` : "/secretaire/dossiers";
}
