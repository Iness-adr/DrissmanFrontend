// listEvaluations – ELV-009 ; getExamEligibility – ELV-011. Phases APRES_MVP et SEMESTRE_2, affichées en mode maquette.
import { getExamEligibility, listEvaluations } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

/** Évaluation pratique la plus récente, ou `null` si aucune n'a été saisie. */
export async function getLatestEvaluation(enrollmentId: string) {
  const { data } = await listEvaluations({ path: { enrollmentId }, query: { page: 0, size: 1, sort: "-evaluatedAt" }, headers: await getAuthHeaders() });
  return data.items[0] ?? null;
}

export async function isExamEligible(enrollmentId: string) {
  return (await getExamEligibility({ path: { enrollmentId }, headers: await getAuthHeaders() })).data.eligible;
}
