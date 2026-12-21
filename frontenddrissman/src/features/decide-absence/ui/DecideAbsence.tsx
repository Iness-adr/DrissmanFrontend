"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, decideAbsence, toApiError, type AbsenceDecision } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field } from "@/shared/ui";

/** Décision sur un justificatif (`decideAbsence` – SEC-003) : le motif est obligatoire dans les deux sens. */
export function DecideAbsence({ absenceReportId, label }: { absenceReportId: string; label: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [pending, setPending] = useState<AbsenceDecision["decision"] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  async function send(decision: AbsenceDecision["decision"]) {
    if (!reason.trim()) {
      setReasonError("Indiquez le motif de votre décision.");
      return;
    }
    setReasonError(undefined);
    setPending(decision);
    setError(null);
    try {
      await decideAbsence({ path: { absenceReportId }, body: { decision, reason: reason.trim() } });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(null);
    }
  }

  return (
    <div role="group" aria-label={`Décision : ${label}`}>
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      <Field label="Motif de la décision" value={reason} onChange={event => setReason(event.target.value)} error={reasonError} required />
      <Button variant="secondary" loading={pending === "JUSTIFY"} disabled={!hydrated || pending !== null} onClick={() => void send("JUSTIFY")}>
        Accepter
      </Button>
      <Button variant="tertiary" loading={pending === "REJECT"} disabled={!hydrated || pending !== null} onClick={() => void send("REJECT")}>
        Refuser
      </Button>
    </div>
  );
}
