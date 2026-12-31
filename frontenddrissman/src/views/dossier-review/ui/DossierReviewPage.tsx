import Link from "next/link";
import { EnrollmentBadges, requiredDocuments } from "@/entities/enrollment";
import { getEnrollmentDocuments, getEnrollmentOr404 } from "@/entities/enrollment/server";
import { DOCUMENT_LABELS } from "@/entities/offer";
import { DecideDocument } from "@/features/decide-document";
import { DecideFile } from "@/features/decide-file";
import { DocumentViewer } from "@/features/view-document";
import { cx, formatCalendarDate, formatDate } from "@/shared/lib";
import { Alert, StatusBadge, pageStyles as styles } from "@/shared/ui";
import { latestByType } from "@/widgets/document-checklist";
import local from "./DossierReviewPage.module.css";

/** Fiche dossier : décision par pièce, puis décision sur le dossier. Aucun « Valider » unique. */
export async function DossierReviewPage({ enrollmentId }: { enrollmentId: string }) {
  const enrollment = await getEnrollmentOr404(enrollmentId);
  const documents = await getEnrollmentDocuments(enrollment.id);
  const latest = latestByType(documents.documents);
  const types = requiredDocuments(documents);
  const open = enrollment.status === "SUBMITTED" && enrollment.fileStatus !== "COMPLETE" && enrollment.fileStatus !== "REFUSED";
  const allValid = types.every(type => latest.get(type)?.status === "VALID");

  return (
    <div className={cx(styles.page, local.review)}>
      <p>
        <Link href="/secretaire/dossiers">Retour aux dossiers</Link>
      </p>
      <h1>Dossier de {enrollment.student.displayName}</h1>
      <p>{enrollment.offerName ?? `Permis ${enrollment.licenceCategory}`}</p>
      <EnrollmentBadges enrollment={enrollment} />
      {enrollment.fileDecisionReason ? (
        <Alert variant="warning" title={enrollment.status === "REFUSED" ? "Motif du refus" : "Dernière décision"}>
          {enrollment.fileDecisionReason}
        </Alert>
      ) : null}
      {documents.expired.length > 0 ? (
        <Alert variant="warning" title="Pièce expirée">
          {documents.expired.map(type => DOCUMENT_LABELS[type]).join(", ")} : le dossier ne peut pas être déclaré complet. Déclarez-le incomplet pour que l’élève dépose une pièce en cours de validité.
        </Alert>
      ) : null}

      <div className={local.columns}>
      <section aria-labelledby="pieces-titre" id="pieces">
        <h2 id="pieces-titre">1. Pièces</h2>
        <ul className={styles.list}>
          {types.map(type => {
            const document = latest.get(type);
            const label = DOCUMENT_LABELS[type];
            return (
              <li key={type} className={styles.panel} aria-label={label}>
                <h3>{label}</h3>
                {document ? (
                  <>
                    <StatusBadge status={document.status} />
                    <p>
                      {document.fileName} • version {document.versionNumber} • déposée le {formatDate(document.uploadedAt)}
                    </p>
                    {document.expiresAt ? <p>{document.status === "EXPIRED" ? `Expirée depuis le ${formatCalendarDate(document.expiresAt)}` : `Valable jusqu’au ${formatCalendarDate(document.expiresAt)}`}</p> : null}
                    {document.rejectionReason ? <p>Motif du rejet : {document.rejectionReason}</p> : null}
                    <DocumentViewer source={{ kind: "enrollment-document", id: document.id }} title={label} />
                    {open && document.status === "PENDING" ? <DecideDocument documentId={document.id} label={label} /> : null}
                  </>
                ) : (
                  <p>Pièce manquante</p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className={cx(styles.panel, local.decision)} aria-labelledby="decision">
        <h2 id="decision">2. Décision sur le dossier</h2>
        {open ? <DecideFile enrollmentId={enrollment.id} allDocumentsValid={allValid} /> : <p>Aucune décision n’est attendue sur ce dossier dans son état actuel.</p>}
      </section>
      </div>
    </div>
  );
}
