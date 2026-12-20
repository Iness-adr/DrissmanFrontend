"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, toApiError, useIntentMutation, type AbsenceReport } from "@/shared/api";
import { formatDateTime, useHydrated } from "@/shared/lib";
import { Alert, ApiErrorPanel, Button, Field, FileUpload } from "@/shared/ui";
import { reportLessonAbsence, sendJustification } from "../api/absence";
import { recallAbsence, rememberAbsence, type StoredAbsence } from "../model/storage";

const ACCEPT = ["application/pdf", "image/jpeg", "image/png"];
const MAX_BYTES = 5 * 1024 * 1024;

export type ReportAbsenceProps = { lessonId: string; canReport: boolean };

/**
 * Signalement d'absence puis dépôt du justificatif. Le signalement est une opération « à confirmer » du contrat ;
 * le dépôt n'est possible qu'avec l'identifiant reçu à la création (aucune lecture élève des signalements).
 */
export function ReportAbsence({ lessonId, canReport }: ReportAbsenceProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [created, setCreated] = useState<StoredAbsence | null>(null);
  // Lu dans le stockage local seulement après l'hydratation (jamais pendant le rendu serveur).
  const report = created ?? (hydrated ? recallAbsence(lessonId) : null);
  const [reported, setReported] = useState<AbsenceReport | null>(null);
  const [sent, setSent] = useState(false);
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
      const stored = { id: result.id, ...(result.justificationDeadline ? { justificationDeadline: result.justificationDeadline } : {}) };
      rememberAbsence(lessonId, stored);
      setCreated(stored);
      setReported(result);
      router.refresh();
    }
  }

  async function onFile(files: File[]) {
    const file = files[0];
    if (!file || !report || uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      await sendJustification(report.id, file);
      setSent(true);
    } catch (caught) {
      setUploadError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setUploading(false);
    }
  }

  return (
    <section aria-labelledby="absence">
      <h2 id="absence">Absence</h2>
      {reported ? (
        <Alert variant="success">
          <p>Votre absence est enregistrée.</p>
          {reported.restoredMinutes > 0 ? <p>{reported.restoredMinutes} minutes vous sont rendues.</p> : null}
        </Alert>
      ) : null}

      {canReport && !report ? (
        <form onSubmit={event => void onSubmit(event)} noValidate>
          {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
          <Field label="Motif de l’absence" value={reason} onChange={event => setReason(event.target.value)} error={reasonError} required />
          <Button type="submit" variant="secondary" loading={pending} disabled={!hydrated}>
            Signaler mon absence
          </Button>
        </form>
      ) : null}

      {report ? (
        <div>
          {report.justificationDeadline ? <p>Justificatif à déposer avant le {formatDateTime(report.justificationDeadline)}.</p> : null}
          {sent ? (
            <Alert variant="success">Justificatif envoyé : il sera examiné par le secrétariat.</Alert>
          ) : (
            <>
              <FileUpload label="Justificatif d’absence" accept={ACCEPT} maxSizeBytes={MAX_BYTES} disabled={!hydrated || uploading} onChange={files => void onFile(files)} />
              {uploadError ? <ApiErrorPanel error={uploadError} /> : null}
            </>
          )}
        </div>
      ) : null}

      {!canReport && !report ? <p>Cette séance ne peut plus être signalée absente.</p> : null}
    </section>
  );
}
