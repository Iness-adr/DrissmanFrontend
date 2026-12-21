"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, decideEnrollmentFile, toApiError, type FileDecision } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field } from "@/shared/ui";

export type DecideFileProps = {
  enrollmentId: string;
  /** Aide affichée ; la règle elle-même est appliquée par le serveur (DOCUMENTS_NOT_ALL_VALID). */
  allDocumentsValid: boolean;
};

/** Décision sur le DOSSIER (`decideEnrollmentFile` – SEC-004), après les décisions sur chaque pièce. */
export function DecideFile({ enrollmentId, allDocumentsValid }: DecideFileProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [pending, setPending] = useState<FileDecision["decision"] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  async function send(body: FileDecision) {
    setPending(body.decision);
    setError(null);
    try {
      await decideEnrollmentFile({ path: { enrollmentId }, body });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(null);
    }
  }

  function declareIncomplete() {
    if (!reason.trim()) {
      setReasonError("Indiquez ce qui manque : l’élève le verra.");
      return;
    }
    setReasonError(undefined);
    void send({ decision: "INCOMPLETE", reason: reason.trim() });
  }

  return (
    <div>
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {!allDocumentsValid ? <p>Toutes les pièces doivent être validées pour déclarer le dossier complet.</p> : null}
      <Field label="Motif (obligatoire pour un dossier incomplet)" value={reason} onChange={event => setReason(event.target.value)} error={reasonError} />
      <Button variant="primary" loading={pending === "COMPLETE"} disabled={!hydrated || pending !== null} onClick={() => void send({ decision: "COMPLETE" })}>
        Déclarer le dossier complet
      </Button>
      <Button variant="secondary" loading={pending === "INCOMPLETE"} disabled={!hydrated || pending !== null} onClick={declareIncomplete}>
        Déclarer le dossier incomplet
      </Button>
    </div>
  );
}
