"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, assignInstructor, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Select } from "@/shared/ui";

type Props = { enrollmentId: string; current: string; instructors: { id: string; name: string }[] };

/** assignInstructor – GER-005. La qualification est contrôlée par le serveur (INSTRUCTOR_NOT_QUALIFIED). */
export function AssignInstructor({ enrollmentId, current, instructors }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [instructorId, setInstructorId] = useState(current);
  const [invalid, setInvalid] = useState<string | undefined>();
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!instructorId) return setInvalid("Choisissez un moniteur.");
    setInvalid(undefined);
    setState("pending");
    setError(null);
    try {
      await assignInstructor({ path: { enrollmentId }, body: { instructorId } });
      setState("done");
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Affecter un moniteur">
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {state === "done" ? <p role="status">Moniteur affecté.</p> : null}
      <Select label="Moniteur référent" placeholder="Choisir…" value={instructorId} error={invalid} onChange={event => setInstructorId(event.target.value)} options={instructors.map(item => ({ value: item.id, label: item.name }))} />
      <Button type="submit" variant="secondary" loading={state === "pending"} disabled={!hydrated}>
        Affecter le moniteur
      </Button>
    </form>
  );
}
