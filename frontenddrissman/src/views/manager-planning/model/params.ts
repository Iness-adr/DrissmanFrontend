import type { SlotValues } from "@/entities/planning";
import { isoToDouala } from "@/shared/lib";

export type NewLessonParams = { enrollmentId?: string; startsAt?: string; endsAt?: string; instructorId?: string; vehicleId?: string; from?: string; to?: string; duration?: string };

/** Valeurs initiales du formulaire, reprises d'un créneau choisi dans la recherche (paramètres d'adresse). */
export function initialSlot(params: NewLessonParams): SlotValues & { enrollmentId: string } {
  const start = params.startsAt && !Number.isNaN(Date.parse(params.startsAt)) ? Date.parse(params.startsAt) : null;
  const end = params.endsAt ? Date.parse(params.endsAt) : Number.NaN;
  const local = start === null ? { date: "", time: "" } : isoToDouala(new Date(start).toISOString());
  const minutes = start !== null && end > start ? Math.round((end - start) / 60_000) : Number(params.duration) || 60;
  return { enrollmentId: params.enrollmentId ?? "", instructorId: params.instructorId ?? "", vehicleId: params.vehicleId ?? "", duration: String(minutes), ...local };
}
