"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, cancelLesson, ifMatchHeaders, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field } from "@/shared/ui";

/** cancelLesson – GER-009 : motif obligatoire et `If-Match`. */
export function CancelLesson({ lessonId, etag }: { lessonId: string; etag: string | null }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason.trim()) return setReasonError("Indiquez le motif de l’annulation.");
    setReasonError(undefined);
    setPending(true);
    setError(null);
    try {
      await cancelLesson({ path: { lessonId }, body: { reason: reason.trim() }, headers: ifMatchHeaders(etag ?? "") });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Annuler la séance">
      {error ? (
        <ApiErrorPanel
          error={error}
          onRetry={() => {
            setError(null);
            router.refresh();
          }}
        />
      ) : null}
      <Field label="Motif de l’annulation" required value={reason} error={reasonError} onChange={event => setReason(event.target.value)} />
      <Button type="submit" variant="secondary" loading={pending} disabled={!hydrated}>
        Annuler la séance
      </Button>
    </form>
  );
}
