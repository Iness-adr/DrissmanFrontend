"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, revokeAssignment, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, Modal } from "@/shared/ui";

/** revokeAssignment – ORG-005 : motif obligatoire, confirmation. */
export function RevokeAssignment({ assignmentId, name }: { assignmentId: string; name: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason.trim()) return setReasonError("Indiquez le motif.");
    setReasonError(undefined);
    setError(null);
    try {
      await revokeAssignment({ path: { assignmentId }, body: { reason: reason.trim() } });
      setOpen(false);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  return (
    <>
      <Button variant="tertiary" disabled={!hydrated} onClick={() => setOpen(true)} aria-label={`Révoquer : ${name}`}>
        Révoquer
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Révoquer ${name}`}>
        <form onSubmit={submit} noValidate>
          {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
          <Field label="Motif de la révocation" required value={reason} error={reasonError} onChange={event => setReason(event.target.value)} />
          <Button type="submit" variant="secondary">
            Confirmer la révocation
          </Button>
          <Button variant="tertiary" onClick={() => setOpen(false)}>
            Annuler
          </Button>
        </form>
      </Modal>
    </>
  );
}
