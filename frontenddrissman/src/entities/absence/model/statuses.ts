import type { AbsenceReport } from "@/shared/api";

/** Filtres proposés au secrétariat, le premier étant la file à traiter. */
export const ABSENCE_STATUS_FILTERS: { value: AbsenceReport["status"]; label: string }[] = [
  { value: "JUSTIFICATION_SUBMITTED", label: "Justificatifs à traiter" },
  { value: "AWAITING_JUSTIFICATION", label: "En attente du justificatif" },
  { value: "JUSTIFIED", label: "Absences justifiées" },
  { value: "JUSTIFICATION_REJECTED", label: "Justificatifs refusés" },
  { value: "RECORDED", label: "Enregistrées sans justificatif" }
];

export function parseAbsenceStatus(value: string | undefined): AbsenceReport["status"] {
  return ABSENCE_STATUS_FILTERS.find(filter => filter.value === value)?.value ?? "JUSTIFICATION_SUBMITTED";
}
