// getOrganization – ORG-002 ; listOrganizationSites – ORG-006 ; getOrganizationDashboard – SGE-001 ;
// listOrganizationsForAdmin – ADM-001 ; listOrganizationDocuments – ORG-002.
import { notFound } from "next/navigation";
import { z } from "zod";
import { ApiError, getOrganization, getOrganizationDashboard, listMyOrganizations, listOrganizationDocuments, listOrganizationPlans, listOrganizationSites, listOrganizationsForAdmin, type OrganizationStatus } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getNetworkDashboard(organizationId: string, from: string, to: string) {
  return (await getOrganizationDashboard({ path: { organizationId }, query: { from, to }, headers: await getAuthHeaders() })).data;
}

export async function getNetworkSites(organizationId: string) {
  return (await listOrganizationSites({ path: { organizationId }, query: { page: 0, size: 100, sort: "name" }, headers: await getAuthHeaders() })).data.items;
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
