import type { Lesson, Unavailability } from "@/shared/api";
import { formatDateTime } from "@/shared/lib";

/** État d'un véhicule, déduit de ses indisponibilités triées par date : le contrat n'a pas de champ d'état (C-20, P-15). */
export function vehicleState(unavailabilities: Pick<Unavailability, "startsAt" | "endsAt" | "reason">[], now: number): string {
  const current = unavailabilities.find(item => Date.parse(item.startsAt) <= now && Date.parse(item.endsAt) > now);
  if (current) return `Indisponible jusqu’au ${formatDateTime(current.endsAt)} : ${current.reason}`;
  const next = unavailabilities.find(item => Date.parse(item.startsAt) > now);
  return next ? `Disponible, puis indisponible à partir du ${formatDateTime(next.startsAt)} : ${next.reason}` : "Disponible";
}

/** Minutes réservées par les séances à venir ou en cours ; une séance annulée ou passée ne compte pas. */
export function bookedMinutes(lessons: Pick<Lesson, "status" | "durationMinutes">[]): number {
  return lessons.filter(lesson => lesson.status === "PLANNED" || lesson.status === "IN_PROGRESS").reduce((sum, lesson) => sum + lesson.durationMinutes, 0);
}
