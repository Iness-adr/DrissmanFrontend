/**
 * Dates de l'API : ISO 8601 en UTC, créneaux [début, fin[. La conversion vers l'heure de Douala se
 * fait à l'affichage seulement, quel que soit le fuseau du navigateur.
 */
export const DISPLAY_TIME_ZONE = "Africa/Douala";

export type TimeSlot = { startsAt: string; endsAt: string };

const WITH_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/;

function parseInstant(value: string): Date {
  const date = new Date(value);
  // Sans fuseau explicite, JavaScript lirait l'heure locale du navigateur : refusé.
  if (!WITH_OFFSET.test(value) || Number.isNaN(date.getTime())) {
    throw new RangeError("Date ISO 8601 avec fuseau attendue.");
  }
  return date;
}

function formatter(options: Intl.DateTimeFormatOptions) {
  const format = new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: DISPLAY_TIME_ZONE });
  return (value: string) => format.format(parseInstant(value));
}

/** « 15/01/2027 » */
export const formatDate = formatter({ day: "2-digit", month: "2-digit", year: "numeric" });
/** « 09:00 » */
export const formatTime = formatter({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
/** « 15/01/2027 09:00 » */
export const formatDateTime = (value: string): string => `${formatDate(value)} ${formatTime(value)}`;

/** « 15/01/2027, 09:00 – 10:00 » ; les deux dates sont données si le créneau change de jour. */
export function formatSlot({ startsAt, endsAt }: TimeSlot): string {
  return formatDate(startsAt) === formatDate(endsAt)
    ? `${formatDate(startsAt)}, ${formatTime(startsAt)} – ${formatTime(endsAt)}`
    : `${formatDateTime(startsAt)} – ${formatDateTime(endsAt)}`;
}

/** Vrai si l'instant est dans [début, fin[. */
export function isWithinSlot(instant: string, slot: TimeSlot): boolean {
  const time = parseInstant(instant).getTime();
  return time >= parseInstant(slot.startsAt).getTime() && time < parseInstant(slot.endsAt).getTime();
}

/** Deux créneaux [début, fin[ qui se touchent ne se chevauchent pas. */
export function slotsOverlap(a: TimeSlot, b: TimeSlot): boolean {
  return (
    parseInstant(a.startsAt).getTime() < parseInstant(b.endsAt).getTime() &&
    parseInstant(b.startsAt).getTime() < parseInstant(a.endsAt).getTime()
  );
}

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Date de calendrier du contrat (`format: date`, ex. une échéance « 2027-01-15 ») : un jour, sans heure ni fuseau,
 * donc sans conversion vers l'heure de Douala (elle déplacerait parfois le jour affiché).
 */
export function formatCalendarDate(value: string): string {
  const match = CALENDAR_DATE.exec(value);
  if (!match) throw new RangeError("Date de calendrier AAAA-MM-JJ attendue.");
  return `${match[3]}/${match[2]}/${match[1]}`;
}

// Douala est à UTC+1 toute l'année (pas d'heure d'été).
const DOUALA_OFFSET = "+01:00";

/** Saisie « 2027-01-15 » et « 09:00 » à l'heure de Douala → instant ISO en UTC, comme l'attend l'API. */
export function doualaToIso(date: string, time: string): string {
  const instant = new Date(`${date}T${time}:00${DOUALA_OFFSET}`);
  if (Number.isNaN(instant.getTime())) throw new RangeError("Date et heure attendues.");
  return instant.toISOString();
}

/** Instant de l'API → valeurs des champs date et heure, à l'heure de Douala. */
export function isoToDouala(value: string): { date: string; time: string } {
  const local = new Date(parseInstant(value).getTime() + 3_600_000).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

/** Période de `days` jours à partir d'une date de Douala (aujourd'hui par défaut), en instants UTC. */
export function todayRange(days: number, date?: string): { date: string; from: string; to: string } {
  const start = date && CALENDAR_DATE.test(date) ? date : isoToDouala(new Date().toISOString()).date;
  const from = doualaToIso(start, "00:00");
  return { date: start, from, to: new Date(Date.parse(from) + days * 86_400_000).toISOString() };
}
