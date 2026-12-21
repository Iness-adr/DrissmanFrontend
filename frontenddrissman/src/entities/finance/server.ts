// getSiteDashboard – GER-015 ; listSitePayments – GER-014 ; listSiteReceivables – GER-016.
// Phase APRES_MVP au contrat officiel, affichées en mode maquette.
import { getSiteDashboard, listSitePayments, listSiteReceivables } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getDashboard(siteId: string, from: string, to: string) {
  return (await getSiteDashboard({ path: { siteId }, query: { from, to }, headers: await getAuthHeaders() })).data;
}

export async function getSitePayments(siteId: string, page: number, size: number) {
  return (await listSitePayments({ path: { siteId }, query: { page, size, sort: "-createdAt" }, headers: await getAuthHeaders() })).data;
}

export async function getSiteReceivables(siteId: string, overdueOnly: boolean, page: number, size: number) {
  return (await listSiteReceivables({ path: { siteId }, query: { overdueOnly, page, size }, headers: await getAuthHeaders() })).data;
}
