// createPayment – ELV-008 ; getPayment – ELV-008 (seule lecture qui fait foi sur l'issue du paiement)
import { createPayment, getPayment, type PaymentCreate } from "@/shared/api";
import { idempotencyHeaders } from "@/shared/api";
import type { IdempotencyIntent } from "@/shared/lib";

/**
 * Seul point d'entrée de création d'un paiement. L'intention (donc la clé `Idempotency-Key`) est un
 * paramètre obligatoire : il est impossible, par le typage, d'envoyer une demande de paiement sans clé.
 */
export async function createInstallmentPayment(enrollmentId: string, body: PaymentCreate, intent: IdempotencyIntent) {
  return (await createPayment({ path: { enrollmentId }, body, headers: idempotencyHeaders(intent) })).data;
}

export async function readPayment(paymentId: string, signal?: AbortSignal) {
  return (await getPayment({ path: { paymentId }, ...(signal ? { signal } : {}) })).data;
}
