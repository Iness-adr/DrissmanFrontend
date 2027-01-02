"use client";

import { Eye } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, downloadEnrollmentDocument, downloadInstructorJustification, downloadJustification, downloadOrganizationDocument, toApiError } from "@/shared/api";
import { sniffType, useHydrated, type ViewableType } from "@/shared/lib";
import { ApiErrorPanel, Button, Modal } from "@/shared/ui";
import styles from "./DocumentViewer.module.css";

export type DocumentSource = { kind: "enrollment-document" | "justification" | "instructor-justification" | "organization-document"; id: string };

// downloadEnrollmentDocument – SEC-002 ; downloadJustification – GER-010 ; downloadOrganizationDocument – ADM-001
async function fetchDocument({ kind, id }: DocumentSource): Promise<Blob> {
  if (kind === "organization-document") return (await downloadOrganizationDocument({ path: { documentId: id }, parseAs: "blob" })).data as Blob;
  // maquette-only : absent du contrat officiel
  if (kind === "instructor-justification") return (await downloadInstructorJustification({ path: { instructorAbsenceId: id }, parseAs: "blob" })).data as Blob;
  const response = kind === "justification" ? await downloadJustification({ path: { absenceReportId: id }, parseAs: "blob" }) : await downloadEnrollmentDocument({ path: { documentId: id }, parseAs: "blob" });
  return response.data as Blob;
}

type Loaded = { url: string; type: ViewableType | null };

/** « Voir » ouvre la pièce dans une fenêtre, à travers le BFF ; l'URL locale est libérée à la fermeture. */
export function DocumentViewer({ source, title }: { source: DocumentSource; title: string }) {
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => () => {
    if (loaded) URL.revokeObjectURL(loaded.url);
  }, [loaded]);

  async function show() {
    setOpen(true);
    setError(null);
    try {
      const blob = await fetchDocument(source);
      const type = sniffType(new Uint8Array(await blob.slice(0, 8).arrayBuffer()));
      setLoaded({ url: URL.createObjectURL(new Blob([blob], { type: type ?? "application/octet-stream" })), type });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  function close() {
    setOpen(false);
    setLoaded(null);
  }

  return (
    <>
      <Button variant="tertiary" onClick={() => void show()} disabled={!hydrated} aria-label={`Voir : ${title}`}>
        <Eye size={18} aria-hidden="true" focusable="false" />
        Voir
      </Button>
      <Modal open={open} onClose={close} title={title}>
        {error ? <ApiErrorPanel error={error} onRetry={() => void show()} /> : null}
        {!error && !loaded ? <p role="status">Chargement de la pièce…</p> : null}
        {loaded?.type === "application/pdf" ? <iframe className={styles.frame} src={loaded.url} title={title} /> : null}
        {/* URL locale (blob) : next/image ne s'applique pas. */}
        {loaded && (loaded.type === "image/jpeg" || loaded.type === "image/png") ? <img className={styles.image} src={loaded.url} alt={title} /> : null}
        {loaded && loaded.type === null ? <p>Ce format ne peut pas être affiché ici.</p> : null}
        {loaded ? (
          <p>
            <a href={loaded.url} download={title}>
              Télécharger
            </a>
          </p>
        ) : null}
      </Modal>
    </>
  );
}
