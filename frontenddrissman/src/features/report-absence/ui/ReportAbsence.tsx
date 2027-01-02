"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AbsenceMinutes } from "@/entities/absence";
import { ApiError, toApiError, useIntentMutation, type AbsenceReport } from "@/shared/api";
import { formatDateTime, useHydrated } from "@/shared/lib";
import { Alert, ApiErrorPanel, Button, Field, FileUpload, pageStyles as styles } from "@/shared/ui";
import { reportLessonAbsence, sendJustification } from "../api/absence";

const ACCEPT = ["application/pdf", "image/jpeg", "image/png"];
const MAX_BYTES = 5 * 1024 * 1024;

export type ReportAbsenceProps = {
  lessonId: string;
  canReport: boolean;
  /** Absence déjà enregistrée, relue sur le serveur. */
  initial: AbsenceReport | null;
  canJustify: boolean;
};

/** Signalement d'absence puis dépôt du justificatif. Personne ne valide la pièce : la règle des 24 h décide seule (P-11, P-12). */
export function ReportAbsence({ lessonId, canReport, initial, canJustify }: ReportAbsenceProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [latest, setLatest] = useState<AbsenceReport | null>(null);
  const report = latest ?? initial;
  const [uploadError, setUploadError] = useState<ApiError | null>(null);
  const [uploading, setUploading] = useState(false);
  const { execute, pending, error } = useIntentMutation(`drissman:absence:${lessonId}`, (text: string, intent) => reportLessonAbsence(lessonId, text, intent));

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (reason.trim().length < 3) {
      setReasonError("Indiquez le motif de votre absence.");
      return;
    }
    setReasonError(undefined);
    const result = await execute(reason.trim());
    if (result) {
      setLatest(result);
      router.refresh();
    }
  }

  async function onFile(files: File[]) {
    const file = files[0];
    if (!file || !report || uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      setLatest(await sendJustification(report.id, file));
      router.refresh();
    } catch (caught) {
      setUploadError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setUploading(false);
    }
  }

  const waiting = report?.status === "AWAITING_JUSTIFICATION";
  return (
    <section aria-labelledby="absence" className={styles.list}>
      <h2 id="absence">Absence</h2>

      {canReport && !report ? (
        <form onSubmit={event => void onSubmit(event)} noValidate className={styles.list}>
          {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
          <p>Votre absence peut entraîner la retenue d’heures prévue par votre offre. Ces heures vous sont rendues si vous prévenez au moins 24 h avant la séance et déposez un justificatif dans les 48 h.</p>
          <Field label="Motif de l’absence" value={reason} onChange={event => setReason(event.target.value)} error={reasonError} required />
          <Button type="submit" variant="secondary" loading={pending} disabled={!hydrated}>
            Signaler mon absence
          </Button>
        </form>
      ) : null}

      {report ? (
        <>
          {latest ? <Alert variant="success">{latest.justificationProvided ? "Justificatif envoyé." : "Votre absence est enregistrée."}</Alert> : null}
          <p>
            Enregistrée le {formatDateTime(report.reportedAt)} • Motif : {report.reason}
          </p>
          <AbsenceMinutes report={report} />
          {report.justificationProvided ? <p>Justificatif fourni.</p> : null}
          {report.type === "LATE_CANCELLATION" && !report.restitution ? <p>L’absence a été signalée moins de 24 h avant la séance : un justificatif ne rend pas les heures automatiquement. Le gérant peut décider de les rendre.</p> : null}
          {waiting && report.justificationDeadline ? (
            latest || canJustify ? (
              <div>
                <p>Justificatif à déposer avant le {formatDateTime(report.justificationDeadline)}.</p>
                <FileUpload label="Justificatif d’absence" accept={ACCEPT} maxSizeBytes={MAX_BYTES} disabled={!hydrated || uploading} onChange={files => void onFile(files)} />
                {uploadError ? <ApiErrorPanel error={uploadError} /> : null}
              </div>
            ) : (
              <p>Le délai pour déposer un justificatif est dépassé depuis le {formatDateTime(report.justificationDeadline)}.</p>
            )
          ) : null}
        </>
      ) : null}

      {!canReport && !report ? <p>Cette séance ne peut plus être signalée absente.</p> : null}
    </section>
  );
}
