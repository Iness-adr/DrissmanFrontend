// createQuote – ELV-002
import { createQuote, idempotencyHeaders } from "@/shared/api";
import type { IdempotencyIntent } from "@/shared/lib";

export async function requestQuote(offerId: string, intent: IdempotencyIntent) {
  return (await createQuote({ body: { offerId }, headers: idempotencyHeaders(intent) })).data;
}
