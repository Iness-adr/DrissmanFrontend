// getEnrollmentAccount – ELV-009 ; listEnrollmentPayments – ELV-009. Lectures réservées au serveur.
import { getEnrollmentAccount, listEnrollmentPayments, type Payment } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getAccount(enrollmentId: string) {
  return (await getEnrollmentAccount({ path: { enrollmentId }, headers: await getAuthHeaders() })).data;
}

/** Paiements les plus récents d'abord (tri fait par le serveur). */
export async function getRecentPayments(enrollmentId: string): Promise<Payment[]> {
  return (await listEnrollmentPayments({ path: { enrollmentId }, query: { page: 0, size: 50, sort: "-createdAt" }, headers: await getAuthHeaders() })).data.items;
}

/** Historique paginé, du plus récent au plus ancien (tri et pages faits par le serveur). */
export async function getPaymentHistory(enrollmentId: string, page: number, size: number) {
  return (await listEnrollmentPayments({ path: { enrollmentId }, query: { page, size, sort: "-createdAt" }, headers: await getAuthHeaders() })).data;
}
