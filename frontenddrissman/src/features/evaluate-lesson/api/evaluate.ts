// createEvaluation – MON-006. Phase APRES_MVP, affichée en mode maquette.
import { createEvaluation, idempotencyHeaders, type EvaluationInput } from "@/shared/api";
import type { IdempotencyIntent } from "@/shared/lib";

export async function evaluate(lessonId: string, body: EvaluationInput, intent: IdempotencyIntent) {
  return (await createEvaluation({ path: { lessonId }, body, headers: idempotencyHeaders(intent) })).data;
}
