"use client";

import type { WeeklySlot } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { Button } from "../Button";
import { Field } from "../Field";
import { Select } from "../Select";
import styles from "../page.module.css";

export type WeekRange = { day: WeeklySlot["day"]; from: string; to: string };

const DAYS: { value: WeekRange["day"]; label: string }[] = [
  { value: "MONDAY", label: "Lundi" },
  { value: "TUESDAY", label: "Mardi" },
  { value: "WEDNESDAY", label: "Mercredi" },
  { value: "THURSDAY", label: "Jeudi" },
  { value: "FRIDAY", label: "Vendredi" },
  { value: "SATURDAY", label: "Samedi" },
  { value: "SUNDAY", label: "Dimanche" }
];

/** `null` si toutes les plages sont valides. Les heures « HH:mm » se comparent comme des textes. */
export function validateRanges(ranges: WeekRange[]): string | null {
  return ranges.every(range => range.from && range.to && range.from < range.to) ? null : "Chaque plage doit avoir un début antérieur à sa fin.";
}

/** Lecture seule des plages, dans l'ordre de la semaine. */
export function WeekSlots({ slots }: { slots: WeeklySlot[] }) {
  return (
    <ul>
      {DAYS.flatMap(({ value, label }) =>
        slots.filter(slot => slot.day === value).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map(slot => (
          <li key={`${value}-${slot.startsAt}`}>
            {label} : {slot.startsAt} – {slot.endsAt}
          </li>
        ))
      )}
    </ul>
  );
}

/** Saisie de plages hebdomadaires : disponibilités, horaires d'un site. `sunday` : le dimanche est-il proposé ? */
export function WeekRanges({ ranges, onChange, sunday = true }: { ranges: WeekRange[]; onChange: (ranges: WeekRange[]) => void; sunday?: boolean }) {
  const hydrated = useHydrated();
  const change = (index: number, patch: Partial<WeekRange>) => onChange(ranges.map((range, position) => (position === index ? { ...range, ...patch } : range)));
  return (
    <>
      {ranges.length === 0 ? <p>Aucune plage définie.</p> : null}
      {ranges.map((range, index) => (
        <div key={index} className={styles.row}>
          <Select label={`Jour de la plage ${index + 1}`} value={range.day} options={sunday ? DAYS : DAYS.filter(day => day.value !== "SUNDAY")} onChange={event => change(index, { day: event.target.value as WeekRange["day"] })} />
          <Field label={`Début de la plage ${index + 1}`} type="time" value={range.from} onChange={event => change(index, { from: event.target.value })} />
          <Field label={`Fin de la plage ${index + 1}`} type="time" value={range.to} onChange={event => change(index, { to: event.target.value })} />
          <Button variant="tertiary" onClick={() => onChange(ranges.filter((_, position) => position !== index))}>
            Retirer la plage {index + 1}
          </Button>
        </div>
      ))}
      <Button variant="tertiary" disabled={!hydrated} onClick={() => onChange([...ranges, { day: "MONDAY", from: "08:00", to: "12:00" }])}>
        Ajouter une plage
      </Button>
    </>
  );
}
