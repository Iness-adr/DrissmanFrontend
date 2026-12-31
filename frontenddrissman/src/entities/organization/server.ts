// getOrganization – ORG-002 ; listOrganizationSites – ORG-006 ; getOrganizationDashboard – SGE-001 ;
// listOrganizationsForAdmin – ADM-001 ; listOrganizationDocuments – ORG-002.
import { notFound } from "next/navigation";
import { z } from "zod";
import { ApiError, getOrganization, getOrganizationDashboard, getSite, listMyOrganizations, listOrganizationDocuments, listOrganizationPlans, listOrganizationSites, listOrganizationsForAdmin, withEtag, type OrganizationStatus } from "@/shared/api";
import { getAuthHeaders, getSessionContext } from "@/shared/auth";

/** Organisation du super-gérant connecté. */
export async function getMyOrganizationId() {
  return (await getSessionContext()).assignments.find(item => item.role === "SUPER_GERANT")?.organizationId;
}

export async function getNetworkDashboard(organizationId: string, from: string, to: string) {
  return (await getOrganizationDashboard({ path: { organizationId }, query: { from, to }, headers: await getAuthHeaders() })).data;
}

export async function getNetworkSites(organizationId: string) {
  return (await listOrganizationSites({ path: { organizationId }, query: { page: 0, size: 100, sort: "name" }, headers: await getAuthHeaders() })).data.items;
}

/** Fiche de gestion d'un site, avec son ETag pour `If-Match` (getSite – GER-001, SG-002). */
export async function getManagedSiteOr404(siteId: string) {
  if (!z.guid().safeParse(siteId).success) notFound();
  try {
    return await withEtag(getSite({ path: { siteId }, headers: await getAuthHeaders() }));
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "forbidden")) notFound();
    throw error;
  }
}

export async function getOrganizations(status: OrganizationStatus, page: number, size: number) {
  return (await listOrganizationsForAdmin({ query: { status, page, size, sort: "-createdAt" }, headers: await getAuthHeaders() })).data;
}

export async function getOrganizationOr404(organizationId: string) {
  if (!z.guid().safeParse(organizationId).success) notFound();
  try {
    return (await getOrganization({ path: { organizationId }, headers: await getAuthHeaders() })).data;
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "forbidden")) notFound();
    throw error;
  }
}

export async function getOrganizationFiles(organizationId: string) {
  return (await listOrganizationDocuments({ path: { organizationId }, headers: await getAuthHeaders() })).data;
}

// maquette-only : absent du contrat officiel
export async function getPlans() {
  return (await listOrganizationPlans()).data;
}

// maquette-only : absent du contrat officiel
export async function getMyApplications() {
  return (await listMyOrganizations({ query: { page: 0, size: 20, sort: "-createdAt" }, headers: await getAuthHeaders() })).data.items;
}
