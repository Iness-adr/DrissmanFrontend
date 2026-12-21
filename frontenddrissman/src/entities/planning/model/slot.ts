import type { Slot } from "@/shared/api";
import { doualaToIso, isoToDouala } from "@/shared/lib";

/** Saisie d'un créneau : date et heure à Douala, durée en minutes. */
export type SlotValues = { instructorId: string; vehicleId: string; date: string; time: string; duration: string };
export type SlotErrors = Partial<Record<keyof SlotValues, string>>;

export function parseSlot(values: SlotValues): { slot: { instructorId: string; vehicleId: string; startsAt: string; endsAt: string }; errors: null } | { slot: null; errors: SlotErrors } {
  const errors: SlotErrors = {};
  if (!values.instructorId) errors.instructorId = "Choisissez un moniteur.";
  if (!values.vehicleId) errors.vehicleId = "Choisissez un véhicule.";
  if (!values.date) errors.date = "Indiquez la date.";
  if (!values.time) errors.time = "Indiquez l’heure.";
  const minutes = Number(values.duration);
  if (!Number.isInteger(minutes) || minutes <= 0) errors.duration = "Indiquez une durée en minutes.";
  if (Object.keys(errors).length > 0) return { slot: null, errors };
  const startsAt = doualaToIso(values.date, values.time);
  return { errors: null, slot: { instructorId: values.instructorId, vehicleId: values.vehicleId, startsAt, endsAt: new Date(Date.parse(startsAt) + minutes * 60_000).toISOString() } };
}

/** Reprend un créneau proposé par le serveur ; les ressources absentes de la proposition sont conservées. */
export function applySlot(values: SlotValues, slot: Slot): SlotValues {
  return {
    ...values,
    ...isoToDouala(slot.startsAt),
    duration: String(Math.round((Date.parse(slot.endsAt) - Date.parse(slot.startsAt)) / 60_000)),
    instructorId: slot.instructor?.id ?? values.instructorId,
    vehicleId: slot.vehicleId ?? values.vehicleId
  };
}
