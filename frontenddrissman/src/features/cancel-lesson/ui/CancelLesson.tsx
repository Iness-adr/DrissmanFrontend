"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, cancelLesson, ifMatchHeaders, toApiError, type CancellationOrigin } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, Select, pageStyles as styles } from "@/shared/ui";

const ORIGINS: { value: CancellationOrigin; label: string }[] = [
  { value: "SCHOOL", label: "L’auto-école (moniteur, véhicule, météo…)" },
  { value: "STUDENT", label: "L’élève" }
];

/** cancelLesson – GER-009 : origine et motif obligatoires, `If-Match`. L'origine décide si des heures sont retenues. */
export function CancelLesson({ lessonId, etag }: { lessonId: string; etag: string | null }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [reason, setReason] = useState("");
  const [origin, setOrigin] = useState<CancellationOrigin | "">("");
  const [errors, setErrors] = useState<{ origin?: string; reason?: string }>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setErrors({ ...(origin ? {} : { origin: "Indiquez qui est à l’origine de l’annulation." }), ...(reason.trim().length < 3 ? { reason: "Indiquez le motif de l’annulation (3 caractères au moins)." } : {}) });
    if (!origin || reason.trim().length < 3) return;
    setPending(true);
    setError(null);
    try {
      await cancelLesson({ path: { lessonId }, body: { reason: reason.trim(), origin }, headers: ifMatchHeaders(etag ?? "") });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Annuler la séance" className={styles.list}>
      {error ? (
        <ApiErrorPanel
          error={error}
          onRetry={() => {
            setError(null);
            router.refresh();
          }}
        />
      ) : null}
      <Select label="Annulation à l’initiative de" required placeholder="Choisir…" value={origin} error={errors.origin} options={ORIGINS} onChange={event => setOrigin(event.target.value as CancellationOrigin | "")} />
      {origin ? <p>{origin === "SCHOOL" ? "Aucune heure n’est retenue à l’élève." : "Comme pour une absence signalée par l’élève, la retenue prévue par l’offre s’applique."}</p> : null}
      <Field label="Motif de l’annulation" required value={reason} error={errors.reason} onChange={event => setReason(event.target.value)} />
      <Button type="submit" variant="secondary" loading={pending} disabled={!hydrated}>
        Annuler la séance
      </Button>
    </form>
  );
}
