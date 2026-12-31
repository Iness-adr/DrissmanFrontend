"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, setInstructorAvailability, toApiError, type WeeklySlot } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, pageStyles as styles, validateRanges, WeekRanges } from "@/shared/ui";

/** setInstructorAvailability – GER-012 : plages hebdomadaires du moniteur pour ce site, à l'heure de Douala. */
export function SetAvailability({ instructorId, siteId, initial }: { instructorId: string; siteId: string; initial: WeeklySlot[] }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [ranges, setRanges] = useState(initial.map(({ day, startsAt, endsAt }) => ({ day, from: startsAt, to: endsAt })));
  const [invalid, setInvalid] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = validateRanges(ranges);
    setInvalid(problem);
    if (problem) return;
    setState("pending");
    setError(null);
    try {
      await setInstructorAvailability({ path: { instructorId }, body: { siteId, slots: ranges.map(({ day, from, to }) => ({ day, startsAt: from, endsAt: to })) } });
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
      <WeekRanges
        ranges={ranges}
        onChange={next => {
          setState("idle");
          setRanges(next);
        }}
      />
      <Button type="submit" variant="primary" loading={state === "pending"} disabled={!hydrated}>
        Enregistrer les disponibilités
      </Button>
    </form>
  );
}
