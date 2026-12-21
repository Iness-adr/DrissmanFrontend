"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, decideEnrollmentDocument, toApiError, type DocumentDecision } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field } from "@/shared/ui";

/** Décision sur UNE pièce (`decideEnrollmentDocument` – SEC-003). Distincte de la décision sur le dossier. */
export function DecideDocument({ documentId, label }: { documentId: string; label: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function send(body: DocumentDecision) {
    setPending(true);
    setError(null);
    try {
      await decideEnrollmentDocument({ path: { documentId }, body });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  function reject(event: React.FormEvent) {
    event.preventDefault();
    if (!reason.trim()) {
      setReasonError("Indiquez le motif du rejet : l’élève le verra.");
      return;
    }
    setReasonError(undefined);
    void send({ decision: "REJECT", reason: reason.trim() });
  }

  return (
    <div>
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {rejecting ? (
        <form onSubmit={reject} noValidate aria-label={`Rejeter : ${label}`}>
          <Field label="Motif du rejet" value={reason} onChange={event => setReason(event.target.value)} error={reasonError} required />
          <Button type="submit" variant="secondary" loading={pending}>
            Confirmer le rejet
          </Button>
          <Button variant="tertiary" onClick={() => setRejecting(false)}>
            Annuler
          </Button>
        </form>
      ) : (
        <>
          <Field label="Date d’expiration de la pièce (facultative)" type="date" value={expiresAt} onChange={event => setExpiresAt(event.target.value)} />
          <Button variant="secondary" loading={pending} disabled={!hydrated} aria-label={`Valider la pièce : ${label}`} onClick={() => void send({ decision: "VALIDATE", ...(expiresAt ? { expiresAt } : {}) })}>
            Valider la pièce
          </Button>
          <Button variant="tertiary" disabled={!hydrated} aria-label={`Rejeter la pièce : ${label}`} onClick={() => setRejecting(true)}>
            Rejeter la pièce
          </Button>
        </>
      )}
    </div>
  );
}
