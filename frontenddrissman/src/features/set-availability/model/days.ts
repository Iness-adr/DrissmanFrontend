import type { WeeklySlot } from "@/shared/api";

export const DAYS: { value: WeeklySlot["day"]; label: string }[] = [
  { value: "MONDAY", label: "Lundi" },
  { value: "TUESDAY", label: "Mardi" },
  { value: "WEDNESDAY", label: "Mercredi" },
  { value: "THURSDAY", label: "Jeudi" },
  { value: "FRIDAY", label: "Vendredi" },
  { value: "SATURDAY", label: "Samedi" },
  { value: "SUNDAY", label: "Dimanche" }
];

/** `null` si toutes les plages sont valides. Les heures « HH:mm » se comparent comme des textes. */
export function validateSlots(slots: WeeklySlot[]): string | null {
  return slots.every(slot => slot.startsAt && slot.endsAt && slot.startsAt < slot.endsAt) ? null : "Chaque plage doit avoir un début antérieur à sa fin.";
}
