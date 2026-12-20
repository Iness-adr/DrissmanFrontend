"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ApiError, toApiError, type DocumentType } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, FileUpload } from "@/shared/ui";
import { uploadDocument } from "../api/upload";

export const DOCUMENT_ACCEPT = ["application/pdf", "image/jpeg", "image/png"];
export const DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;

export type UploadDocumentProps = { enrollmentId: string; documentType: DocumentType; label: string; replacing: boolean };

/** Dépôt (ou remplacement) d'une pièce : le fichier part dès qu'il est choisi, la liste se recharge ensuite. */
export function UploadDocument({ enrollmentId, documentType, label, replacing }: UploadDocumentProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const busy = useRef(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function onChange(files: File[]) {
    const file = files[0];
    if (!file || busy.current) return;
    busy.current = true;
    setSending(true);
    setError(null);
    try {
      await uploadDocument(enrollmentId, documentType, file);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  return (
    <div>
      <FileUpload label={replacing ? `Remplacer : ${label}` : `Déposer : ${label}`} accept={DOCUMENT_ACCEPT} maxSizeBytes={DOCUMENT_MAX_BYTES} disabled={!hydrated || sending} onChange={files => void onChange(files)} />
      {sending ? <p role="status">Envoi en cours…</p> : null}
      {error ? <ApiErrorPanel error={error} /> : null}
    </div>
  );
}
