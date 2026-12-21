"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, setInstructorAvailability, toApiError, type WeeklySlot } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, Select, pageStyles as styles } from "@/shared/ui";
import { DAYS, validateSlots } from "../model/days";

/** setInstructorAvailability – GER-012 : plages hebdomadaires du moniteur pour ce site, à l'heure de Douala. */
export function SetAvailability({ instructorId, siteId, initial }: { instructorId: string; siteId: string; initial: WeeklySlot[] }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [slots, setSlots] = useState(initial);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);
  const change = (index: number, patch: Partial<WeeklySlot>) => {
    setState("idle");
    setSlots(current => current.map((slot, position) => (position === index ? { ...slot, ...patch } : slot)));
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = validateSlots(slots);
    setInvalid(problem);
    if (problem) return;
    setState("pending");
    setError(null);
    try {
      await setInstructorAvailability({ path: { instructorId }, body: { siteId, slots } });
      setState("done");
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Plages hebdomadaires" className={styles.list}>
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {invalid ? <p role="alert">{invalid}</p> : null}
      {state === "done" ? <p role="status">Disponibilités enregistrées.</p> : null}
      {slots.length === 0 ? <p>Aucune plage définie.</p> : null}
      {slots.map((slot, index) => (
        <div key={index} className={styles.row}>
          <Select label={`Jour de la plage ${index + 1}`} value={slot.day} options={DAYS} onChange={event => change(index, { day: event.target.value as WeeklySlot["day"] })} />
          <Field label={`Début de la plage ${index + 1}`} type="time" value={slot.startsAt} onChange={event => change(index, { startsAt: event.target.value })} />
          <Field label={`Fin de la plage ${index + 1}`} type="time" value={slot.endsAt} onChange={event => change(index, { endsAt: event.target.value })} />
          <Button variant="tertiary" onClick={() => setSlots(current => current.filter((_, position) => position !== index))}>
            Retirer la plage {index + 1}
          </Button>
        </div>
      ))}
      <Button variant="tertiary" disabled={!hydrated} onClick={() => setSlots(current => [...current, { day: "MONDAY", startsAt: "08:00", endsAt: "12:00" }])}>
        Ajouter une plage
      </Button>
      <Button type="submit" variant="primary" loading={state === "pending"} disabled={!hydrated}>
        Enregistrer les disponibilités
      </Button>
    </form>
  );
}
