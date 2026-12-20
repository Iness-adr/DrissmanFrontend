// getContract – ELV-005. Lecture réservée au serveur.
import { getContract } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getEnrollmentContract(enrollmentId: string) {
  return (await getContract({ path: { enrollmentId }, headers: await getAuthHeaders() })).data;
}
