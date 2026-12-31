// listSiteEnrollments – SEC-001. File des dossiers d'un site, réservée au serveur (espaces du personnel).
import { listSiteEnrollments, type EnrollmentStatus, type FileStatus } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export type SiteEnrollmentFilters = { status?: EnrollmentStatus | undefined; fileStatus?: FileStatus | undefined; q?: string | undefined; oldestFirst?: boolean | undefined };

/**
 * Filtres, tri et pages sont faits par le serveur. Le contrat donne aussi l'état « En attente » aux brouillons : sans
 * autre choix, on n'y montre que les dossiers soumis, que le secrétariat peut réellement traiter.
 */
export async function getSiteEnrollments(siteId: string, filters: SiteEnrollmentFilters, page: number, size: number) {
  const status = filters.status ?? (filters.fileStatus === "PENDING" ? "SUBMITTED" : undefined);
  // maquette-only : absent du contrat officiel (recherche « q »)
  const query = { ...(filters.q ? { q: filters.q } : {}), page, size, sort: filters.oldestFirst ? "submittedAt" : "-createdAt", ...(status ? { status } : {}), ...(filters.fileStatus ? { fileStatus: filters.fileStatus } : {}) };
  return (await listSiteEnrollments({ path: { siteId }, query, headers: await getAuthHeaders() })).data;
}

/** Compteur tiré de la liste elle-même (`totalItems`), décision 7 : aucun endpoint de statistiques. */
export async function countSiteEnrollments(siteId: string, filters: SiteEnrollmentFilters): Promise<number> {
  return (await getSiteEnrollments(siteId, filters, 0, 1)).totalItems;
}
