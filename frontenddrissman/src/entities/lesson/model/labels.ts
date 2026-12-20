import type { AbsenceType } from "@/shared/api";

export const ABSENCE_LABELS: Record<AbsenceType, string> = {
  REPORTED_IN_TIME: "Absence signalée à temps",
  JUSTIFIED: "Absence justifiée",
  LATE_CANCELLATION: "Annulation tardive",
  NO_SHOW: "Absence non signalée"
};

/** Fenêtre de planning envoyée au serveur : les instants sont en UTC (ISO 8601). */
export function planningWindow(now: number, days: number): { from: string; to: string } {
  return { from: new Date(now).toISOString(), to: new Date(now + days * 86_400_000).toISOString() };
}

/** Une séance peut être signalée absente tant qu'elle est planifiée. */
export function canReportAbsence(lesson: { status: string }): boolean {
  return lesson.status === "PLANNED";
}
