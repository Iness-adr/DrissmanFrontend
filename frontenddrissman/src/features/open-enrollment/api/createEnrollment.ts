// createEnrollment – ELV-003
import { createEnrollment, idempotencyHeaders } from "@/shared/api";
import type { IdempotencyIntent } from "@/shared/lib";

export async function openEnrollment(quoteId: string, intent: IdempotencyIntent) {
  return (await createEnrollment({ body: { quoteId }, headers: idempotencyHeaders(intent) })).data;
}
