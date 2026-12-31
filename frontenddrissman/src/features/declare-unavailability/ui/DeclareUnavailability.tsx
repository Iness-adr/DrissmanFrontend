"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, createInstructorUnavailability, createVehicleUnavailability, toApiError, type Unavailability } from "@/shared/api";
import { doualaToIso, useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, pageStyles as styles } from "@/shared/ui";
import { UnavailabilityCard } from "./UnavailabilityCard";

type Target = { kind: "instructor" | "vehicle"; id: string };

/**
 * createInstructorUnavailability, createVehicleUnavailability – GER-012.
 * Celles d'un véhicule sont relues par la page. Le contrat ne liste pas celles d'un moniteur : seules
 * les indisponibilités créées ici peuvent être annulées (lot 5).
 */
export function DeclareUnavailability({ target }: { target: Target }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [values, setValues] = useState({ from: "", fromTime: "08:00", to: "", toTime: "18:00", reason: "" });
  const [invalid, setInvalid] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [created, setCreated] = useState<Unavailability[]>([]);
  const [done, setDone] = useState(false);
  const bind = (key: keyof typeof values) => ({ value: values[key], onChange: (event: { target: { value: string } }) => setValues(current => ({ ...current, [key]: event.target.value })) });

  async function send(body: { startsAt: string; endsAt: string; reason: string }) {
    setPending(true);
    setError(null);
    setDone(false);
    try {
      if (target.kind === "vehicle") {
        await createVehicleUnavailability({ path: { vehicleId: target.id }, body });
      } else {
        const { data } = await createInstructorUnavailability({ path: { instructorId: target.id }, body });
        setCreated(current => [...current, data]);
      }
      setDone(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!values.from || !values.to || !values.reason.trim()) return setInvalid("Indiquez le début, la fin et le motif.");
    const startsAt = doualaToIso(values.from, values.fromTime);
    const endsAt = doualaToIso(values.to, values.toTime);
    if (endsAt <= startsAt) return setInvalid("La fin doit suivre le début.");
    setInvalid(null);
    void send({ startsAt, endsAt, reason: values.reason.trim() });
  }

  return (
    <div className={styles.list}>
      <form onSubmit={submit} noValidate aria-label="Déclarer une indisponibilité" className={styles.list}>
        {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
        {invalid ? <p role="alert">{invalid}</p> : null}
        {done ? <p role="status">Indisponibilité enregistrée.</p> : null}
        <div className={styles.row}>
          <Field label="Du" type="date" {...bind("from")} />
          <Field label="Heure de début" type="time" {...bind("fromTime")} />
          <Field label="Au" type="date" {...bind("to")} />
          <Field label="Heure de fin" type="time" {...bind("toTime")} />
        </div>
        <Field label="Motif" {...bind("reason")} />
        <Button type="submit" variant="secondary" loading={pending} disabled={!hydrated}>
          Déclarer l’indisponibilité
        </Button>
      </form>
      {created.map(item => (
        <UnavailabilityCard key={item.id} item={item} manage onCancelled={() => setCreated(current => current.filter(other => other.id !== item.id))} />
      ))}
    </div>
  );
}
