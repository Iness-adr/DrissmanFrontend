"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, decideInstructorAbsence, toApiError, type InstructorAbsenceDecision } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, pageStyles as styles } from "@/shared/ui";

type Decision = InstructorAbsenceDecision["decision"];

/** Accepter ou refuser une demande d'absence (P-14). Accepter n'attend pas que les séances soient réorganisées. */
export function DecideInstructorAbsence({ instructorAbsenceId, about }: { instructorAbsenceId: string; about: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState<Decision | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  async function send(decision: Decision) {
    setPending(decision);
    setError(null);
    try {
      // maquette-only : absent du contrat officiel
      await decideInstructorAbsence({ path: { instructorAbsenceId }, body: { decision, ...(reason.trim() ? { reason: reason.trim() } : {}) } });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(null);
    }
  }

  return (
    <div role="group" aria-label={`Décision : ${about}`} className={styles.list}>
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      <Field label="Message au moniteur" help="Facultatif. Le moniteur le lira avec votre décision." value={reason} onChange={event => setReason(event.target.value)} />
      <div className={styles.row}>
        <Button variant="secondary" loading={pending === "ACCEPT"} disabled={!hydrated || pending !== null} onClick={() => void send("ACCEPT")}>
          Accepter
        </Button>
        <Button variant="tertiary" loading={pending === "REFUSE"} disabled={!hydrated || pending !== null} onClick={() => void send("REFUSE")}>
          Refuser
        </Button>
      </div>
    </div>
  );
}
