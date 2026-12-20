import type { IdempotencyIntent } from "@/shared/lib";

/** En-tête des opérations qui exigent `Idempotency-Key`. */
export function idempotencyHeaders(intent: IdempotencyIntent): { "Idempotency-Key": string } {
  return { "Idempotency-Key": intent.key };
}

/** En-tête `If-Match` avec l'ETag mémorisé à la lecture. Sur 412 (kind « stale »), recharger. */
export function ifMatchHeaders(etag: string): { "If-Match": string } {
  return { "If-Match": etag };
}

/** Joint à la donnée lue son ETag : `const { data, etag } = await withEtag(getSite(...))`. */
export async function withEtag<Data>(call: Promise<{ data: Data; response?: Response }>): Promise<{ data: Data; etag: string | null }> {
  const { data, response } = await call;
  return { data, etag: response?.headers.get("ETag") ?? null };
}
