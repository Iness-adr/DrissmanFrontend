// submitEnrollment – ELV-006
import { idempotencyHeaders, submitEnrollment } from "@/shared/api";
import type { IdempotencyIntent } from "@/shared/lib";

/** `termsVersion` : version de l'offre acceptée (le contrat ne fournit pas d'autre numéro, voir docs/DECISIONS.md). */
export async function submitWithTerms(enrollmentId: string, termsVersion: string, intent: IdempotencyIntent) {
  return (await submitEnrollment({ path: { enrollmentId }, body: { termsAccepted: true, termsVersion }, headers: idempotencyHeaders(intent) })).data;
}
