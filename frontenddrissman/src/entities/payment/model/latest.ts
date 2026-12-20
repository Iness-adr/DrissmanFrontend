import type { Payment } from "@/shared/api";

/** Dernier paiement (le plus récent) de chaque échéance, d'après une liste triée du plus récent au plus ancien. */
export function latestPaymentByInstallment(payments: Payment[]): Map<string, Payment> {
  const latest = new Map<string, Payment>();
  for (const payment of payments) if (!latest.has(payment.installmentId)) latest.set(payment.installmentId, payment);
  return latest;
}
