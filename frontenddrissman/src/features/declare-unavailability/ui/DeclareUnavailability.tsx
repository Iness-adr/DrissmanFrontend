"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, cancelUnavailability, createInstructorUnavailability, createVehicleUnavailability, toApiError, type Unavailability } from "@/shared/api";
import { doualaToIso, formatSlot, useHydrated } from "@/shared/lib";
import { Alert, ApiErrorPanel, Button, Field, pageStyles as styles } from "@/shared/ui";

type Target = { kind: "instructor" | "vehicle"; id: string };

/**
 * createInstructorUnavailability, createVehicleUnavailability, cancelUnavailability – GER-012.
 * Le contrat n'offre aucune liste : seules les indisponibilités créées ici peuvent être annulées.
 */
export function DeclareUnavailability({ target }: { target: Target }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [values, setValues] = useState({ from: "", fromTime: "08:00", to: "", toTime: "18:00", reason: "" });
  const [invalid, setInvalid] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [created, setCreated] = useState<Unavailability[]>([]);
  const bind = (key: keyof typeof values) => ({ value: values[key], onChange: (event: { target: { value: string } }) => setValues(current => ({ ...current, [key]: event.target.value })) });

  async function attempt(action: () => Promise<void>) {
    setPending(true);
    setError(null);
    try {
      await action();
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
    const body = { startsAt, endsAt, reason: values.reason.trim() };
    void attempt(async () => {
      const { data } = target.kind === "vehicle" ? await createVehicleUnavailability({ path: { vehicleId: target.id }, body }) : await createInstructorUnavailability({ path: { instructorId: target.id }, body });
      setCreated(current => [...current, data]);
    });
  }

  return (
    <div className={styles.list}>
      <form onSubmit={submit} noValidate aria-label="Déclarer une indisponibilité" className={styles.list}>
        {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
        {invalid ? <p role="alert">{invalid}</p> : null}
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
        <Alert key={item.id} variant={item.impactedLessons.length > 0 ? "warning" : "success"} title="Indisponibilité enregistrée">
          <p>
            {formatSlot(item)} • {item.reason}
          </p>
          {item.impactedLessons.length > 0 ? (
            <>
              <p>Séances touchées, à replanifier :</p>
              <ul>
                {item.impactedLessons.map(lesson => (
                  <li key={lesson.id}>
                    <a href={`/gerant/planning/${lesson.id}`}>
                      {lesson.student.displayName}, {formatSlot(lesson)}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>Aucune séance touchée.</p>
          )}
          <Button
            variant="tertiary"
            onClick={() =>
              void attempt(async () => {
                await cancelUnavailability({ path: { unavailabilityId: item.id } });
                setCreated(current => current.filter(other => other.id !== item.id));
              })
            }
          >
            Annuler cette indisponibilité
          </Button>
        </Alert>
      ))}
    </div>
  );
}
