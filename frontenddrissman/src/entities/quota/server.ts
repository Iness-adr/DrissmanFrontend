// getQuotas – ELV-005. Lecture réservée au serveur.
import { getQuotas } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getEnrollmentQuotas(enrollmentId: string) {
  return (await getQuotas({ path: { enrollmentId }, headers: await getAuthHeaders() })).data;
}
