const DAY = 86_400_000;
const CALENDAR = /^\d{4}-\d{2}-\d{2}$/;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Semaine (lundi à dimanche) du jour choisi, au format AAAA-MM-JJ ; une date invalide revient à `today`. */
export function weekOf(selected: string | undefined, today: string) {
  const day = selected && CALENDAR.test(selected) && !Number.isNaN(Date.parse(selected)) ? selected : today;
  const time = Date.parse(`${day}T00:00:00Z`);
  const monday = time - ((new Date(time).getUTCDay() + 6) % 7) * DAY;
  return { day, days: Array.from({ length: 7 }, (_, index) => iso(monday + index * DAY)), previous: iso(time - 7 * DAY), next: iso(time + 7 * DAY) };
}
