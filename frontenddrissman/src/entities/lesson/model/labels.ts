import type { AbsenceType } from "@/shared/api";

export const ABSENCE_LABELS: Record<AbsenceType, string> = {
  REPORTED_IN_TIME: "Absence signalée au moins 24 h avant",
  LATE_CANCELLATION: "Absence signalée moins de 24 h avant",
  NO_SHOW: "Absence non signalée"
};

/** Fenêtre de planning envoyée au serveur : les instants sont en UTC (ISO 8601). */
export function planningWindow(now: number, days: number): { from: string; to: string } {
  return { from: new Date(now).toISOString(), to: new Date(now + days * 86_400_000).toISOString() };
}

/** Séances passées des douze derniers mois. */
export function pastWindow(now: number): { from: string; to: string } {
  return { from: new Date(now - 365 * 86_400_000).toISOString(), to: new Date(now).toISOString() };
}

/** Une séance peut être signalée absente tant qu'elle est planifiée. */
export function canReportAbsence(lesson: { status: string }): boolean {
  return lesson.status === "PLANNED";
}
