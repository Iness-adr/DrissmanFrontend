const label = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const day = (date: Date) => date.toISOString().slice(0, 10);

export type Month = { label: string; from: string; to: string };

/** Les `count` derniers mois, le mois en cours en dernier (bornes au format AAAA-MM-JJ). */
export function lastMonths(now: Date, count: number): Month[] {
  return Array.from({ length: count }, (_, index) => {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (count - 1 - index), 1));
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
    return { label: label.format(start), from: day(start), to: day(end) };
  });
}
