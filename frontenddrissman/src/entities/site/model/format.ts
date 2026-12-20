import type { Address, OpeningHours } from "@/shared/api";

const DAYS: Record<OpeningHours["day"], string> = {
  MONDAY: "Lundi",
  TUESDAY: "Mardi",
  WEDNESDAY: "Mercredi",
  THURSDAY: "Jeudi",
  FRIDAY: "Vendredi",
  SATURDAY: "Samedi",
  SUNDAY: "Dimanche"
};

export const SCHEMA_DAYS: Record<OpeningHours["day"], string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday"
};

/** Une ligne par jour ouvert, dans l'ordre de la semaine ; les plages d'un même jour sont réunies. */
export function weekHours(hours: OpeningHours[]): { day: string; ranges: string }[] {
  return (Object.keys(DAYS) as OpeningHours["day"][]).flatMap(day => {
    const ranges = hours
      .filter(item => item.day === day)
      .sort((a, b) => a.opensAt.localeCompare(b.opensAt))
      .map(item => `${item.opensAt} – ${item.closesAt}`);
    return ranges.length > 0 ? [{ day: DAYS[day], ranges: ranges.join(", ") }] : [];
  });
}

export function formatAddress({ line, district, city }: Address): string {
  return [line, district, city].filter(Boolean).join(", ");
}

const decimal = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${decimal.format(meters / 1000)} km`;
}

export function formatRating(rating: number): string {
  return decimal.format(rating);
}
