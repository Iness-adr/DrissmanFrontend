import type { Enrollment } from "@/shared/api";

/** Étapes du tunnel, dans l'ordre. L'étape courante se déduit du statut du dossier. */
export const ENROLLMENT_STEPS = [{ label: "Pièces" }, { label: "Soumission" }, { label: "Paiement" }, { label: "Confirmation" }] as const;

export function currentStep(enrollment: Pick<Enrollment, "status">, hasPaid: boolean): number {
  if (enrollment.status === "DRAFT") return 0;
  if (enrollment.status === "SUBMITTED") return hasPaid ? 3 : 2;
  return 3;
}
