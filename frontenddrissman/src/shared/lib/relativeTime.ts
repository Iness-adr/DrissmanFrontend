import { formatDate } from "./dates";

/** « Il y a 2 h » (maquettes des notifications) ; au-delà d'une semaine, la date. */
export function formatRelative(iso: string, now: number = Date.now()): string {
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "À l’instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  if (minutes < 1440) return `Il y a ${Math.floor(minutes / 60)} h`;
  if (minutes < 10_080) return `Il y a ${Math.floor(minutes / 1440)} j`;
  return formatDate(iso);
}
