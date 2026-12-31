import { DOCUMENT_LABELS } from "@/entities/offer";
import { UploadDocument } from "@/features/upload-enrollment-document";
import type { DocumentType, EnrollmentDocument } from "@/shared/api";
import { formatCalendarDate, formatDate } from "@/shared/lib";
import { StatusBadge, pageStyles } from "@/shared/ui";
import styles from "./DocumentChecklist.module.css";

export type DocumentChecklistProps = {
  enrollmentId: string;
  /** Pièces exigées pour ce dossier (`requiredDocuments`). */
  required: DocumentType[];
  /** Toutes les versions déposées ; la plus récente de chaque type fait foi. */
  documents: EnrollmentDocument[];
  /** Dépôt et remplacement permis seulement tant que le dossier est en brouillon ou à compléter. */
  editable: boolean;
};

/** La version la plus récente de chaque type de pièce. */
export function latestByType(documents: EnrollmentDocument[]): Map<DocumentType, EnrollmentDocument> {
  const latest = new Map<DocumentType, EnrollmentDocument>();
  for (const document of documents) {
    const current = latest.get(document.documentType);
    if (!current || document.versionNumber > current.versionNumber) latest.set(document.documentType, document);
  }
  return latest;
}

/** Toutes les pièces exigées sont déposées et aucune n'est refusée ou expirée. */
export function documentsReady(required: DocumentType[], documents: EnrollmentDocument[]): boolean {
  const latest = latestByType(documents);
  return required.every(type => {
    const document = latest.get(type);
    return document !== undefined && document.status !== "REFUSED" && document.status !== "EXPIRED";
  });
}

export function DocumentChecklist({ enrollmentId, required, documents, editable }: DocumentChecklistProps) {
  const latest = latestByType(documents);
  if (required.length === 0) return <p>Aucune pièce n’est exigée pour ce dossier.</p>;
  return (
    <ul className={pageStyles.list} id="pieces">
      {required.map(type => {
        const document = latest.get(type);
        const label = DOCUMENT_LABELS[type];
        return (
          <li key={type} className={styles.item}>
            <div className={styles.head}>
              <strong>{label}</strong>
              {document ? <StatusBadge status={document.status} /> : <span>Non déposée</span>}
            </div>
            {document ? (
              <p className={styles.meta}>
                {document.fileName} • version {document.versionNumber} • déposée le {formatDate(document.uploadedAt)}
              </p>
            ) : null}
            {document?.status === "REFUSED" && document.rejectionReason ? <p>Motif du refus : {document.rejectionReason}</p> : null}
            {document?.expiresAt ? <p>{document.status === "EXPIRED" ? `Expirée depuis le ${formatCalendarDate(document.expiresAt)} : une pièce en cours de validité est nécessaire.` : `Valable jusqu’au ${formatCalendarDate(document.expiresAt)}.`}</p> : null}
            {editable ? <UploadDocument enrollmentId={enrollmentId} documentType={type} label={label} replacing={Boolean(document)} /> : null}
          </li>
        );
      })}
    </ul>
  );
}
