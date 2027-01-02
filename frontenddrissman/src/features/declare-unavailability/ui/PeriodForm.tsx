"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, toApiError, type UnavailabilityCreate } from "@/shared/api";
import { doualaToIso, useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, pageStyles as styles } from "@/shared/ui";

type Props = { label: string; submitLabel: string; doneLabel: string; send: (body: UnavailabilityCreate) => Promise<unknown> };
const EMPTY = { from: "", fromTime: "08:00", to: "", toTime: "18:00", reason: "" };

/** Une période (date et heure de début, date et heure de fin) et son motif, à l'heure de Douala. */
export function PeriodForm({ label, submitLabel, doneLabel, send }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [values, setValues] = useState(EMPTY);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState(false);
  const bind = (key: keyof typeof values) => ({ value: values[key], onChange: (event: { target: { value: string } }) => setValues(current => ({ ...current, [key]: event.target.value })) });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setDone(false);
    if (!values.from || !values.to || !values.fromTime || !values.toTime || !values.reason.trim()) return setInvalid("Indiquez le début, la fin et le motif.");
    const startsAt = doualaToIso(values.from, values.fromTime);
    const endsAt = doualaToIso(values.to, values.toTime);
    if (endsAt <= startsAt) return setInvalid("La fin doit suivre le début.");
    setInvalid(null);
    setPending(true);
    setError(null);
    try {
      await send({ startsAt, endsAt, reason: values.reason.trim() });
      setDone(true);
      setValues(EMPTY);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={event => void submit(event)} noValidate aria-label={label} className={styles.list}>
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {invalid ? <p role="alert">{invalid}</p> : null}
      {done ? <p role="status">{doneLabel}</p> : null}
      <div className={styles.row}>
        <Field label="Du" type="date" {...bind("from")} />
        <Field label="Heure de début" type="time" {...bind("fromTime")} />
        <Field label="Au" type="date" {...bind("to")} />
        <Field label="Heure de fin" type="time" {...bind("toTime")} />
      </div>
      <Field label="Motif" {...bind("reason")} />
      <Button type="submit" variant="secondary" loading={pending} disabled={!hydrated}>
        {submitLabel}
      </Button>
    </form>
  );
}
