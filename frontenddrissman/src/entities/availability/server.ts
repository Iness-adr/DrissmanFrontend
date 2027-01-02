// Plages habituelles de l'élève (décision 6) : indicatives, elles ne bloquent jamais une séance.
import { getMyAvailability, getStudentAvailability } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getMySlots() {
  // maquette-only : absent du contrat officiel
  return (await getMyAvailability({ headers: await getAuthHeaders() })).data.slots;
}

export async function getStudentSlots(enrollmentId: string) {
  // maquette-only : absent du contrat officiel
  return (await getStudentAvailability({ path: { enrollmentId }, headers: await getAuthHeaders() })).data.slots;
}
