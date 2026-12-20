import type { PaymentMethod } from "@/shared/api";

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  ORANGE_MONEY: "Orange Money",
  MTN_MOBILE_MONEY: "MTN Mobile Money",
  CARD: "Carte bancaire"
};

/** « Partiellement soldé » se calcule depuis l'échéancier (décision 11) : au moins une échéance payée et une non payée. */
export function settlementState(installments: { status: string }[]): "none" | "partial" | "settled" {
  if (installments.length === 0) return "none";
  const paid = installments.filter(item => item.status === "PAID").length;
  if (paid === 0) return "none";
  return paid === installments.length ? "settled" : "partial";
}

export const SETTLEMENT_LABELS = { none: "Aucun versement", partial: "Partiellement soldé", settled: "Soldé" } as const;
