"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, createCommissionSchedule, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, pageStyles as styles } from "@/shared/ui";

/** createCommissionSchedule – ADM-005. Un nouveau barème ne modifie pas les commissions déjà calculées. */
export function CreateSchedule() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [rate, setRate] = useState("");
  const [date, setDate] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const ratePercent = Number(rate.trim().replace(",", "."));
    const wrong = !rate.trim() || !Number.isFinite(ratePercent) || ratePercent < 0 || ratePercent > 100 || !date;
    setInvalid(wrong);
    if (wrong) return;
    setPending(true);
    setError(null);
    try {
      await createCommissionSchedule({ body: { ratePercent, effectiveFrom: new Date(`${date}T00:00:00+01:00`).toISOString() } });
      setRate("");
      setDate("");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Nouveau barème">
      {error ? <ApiErrorPanel error={error} /> : null}
      <Field label="Taux (%)" inputMode="decimal" required value={rate} onChange={event => setRate(event.target.value)} />
      <Field label="En vigueur à partir du" type="date" required value={date} onChange={event => setDate(event.target.value)} />
      {invalid ? <p role="alert">Indiquez un taux entre 0 et 100 et une date.</p> : null}
      <Button type="submit" variant="primary" loading={pending} disabled={!hydrated}>
        Enregistrer le barème
      </Button>
    </form>
  );
}
