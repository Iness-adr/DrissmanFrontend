// getSiteDashboard – GER-015 ; listSitePayments – GER-014 ; listSiteReceivables – GER-016 ; listSiteBalances – GER-007.
// Phase APRES_MVP au contrat officiel, affichées en mode maquette.
import { getSiteDashboard, listSiteBalances, listSitePayments, listSiteReceivables, type PaymentStatus } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getDashboard(siteId: string, from: string, to: string) {
  return (await getSiteDashboard({ path: { siteId }, query: { from, to }, headers: await getAuthHeaders() })).data;
}

/** Paiements du plus récent au plus ancien ; `from` et `to` sont des jours (AAAA-MM-JJ). */
export async function getSitePayments(siteId: string, page: number, size: number, filters: { status?: PaymentStatus; from?: string; to?: string } = {}) {
  return (await listSitePayments({ path: { siteId }, query: { ...filters, page, size, sort: "-createdAt" }, headers: await getAuthHeaders() })).data;
}

export async function getSiteReceivables(siteId: string, overdueOnly: boolean, page: number, size: number) {
  return (await listSiteReceivables({ path: { siteId }, query: { overdueOnly, page, size }, headers: await getAuthHeaders() })).data;
}

/** Solde de chaque inscription ; `unsettledOnly` écarte celles qui sont soldées. */
export async function getSiteBalances(siteId: string, unsettledOnly: boolean, page: number, size: number) {
  // maquette-only : absent du contrat officiel
  return (await listSiteBalances({ path: { siteId }, query: { unsettledOnly, page, size }, headers: await getAuthHeaders() })).data;
}
