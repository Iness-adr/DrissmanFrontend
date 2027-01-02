"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, toApiError, uploadInstructorJustification } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, FileUpload } from "@/shared/ui";

const ACCEPT = ["application/pdf", "image/jpeg", "image/png"];
const MAX_BYTES = 5 * 1024 * 1024;

/** Justificatif joint par le moniteur à sa demande, quand il en faut un (P-14). */
export function JustifyInstructorAbsence({ instructorAbsenceId, label }: { instructorAbsenceId: string; label: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function send(file: File) {
    setSending(true);
    setError(null);
    try {
      // maquette-only : absent du contrat officiel
      await uploadInstructorJustification({ path: { instructorAbsenceId }, body: { file } });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      {error ? <ApiErrorPanel error={error} /> : null}
      <FileUpload label={label} accept={ACCEPT} maxSizeBytes={MAX_BYTES} disabled={!hydrated || sending} onChange={files => (files[0] ? void send(files[0]) : undefined)} />
    </div>
  );
}
