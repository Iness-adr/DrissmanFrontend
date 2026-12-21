import { CheckCircle2 } from "lucide-react";
import { notFound } from "next/navigation";
import { APPLICATION_STEPS } from "@/entities/organization";
import { getMyApplications, getOrganizationFiles } from "@/entities/organization/server";
import { UploadOrganizationDocument } from "@/features/upload-organization-document";
import { ApiError } from "@/shared/api";
import { ButtonLink, Stepper, StatusBadge } from "@/shared/ui";
import styles from "./SchoolApplicationStatusPage.module.css";

// Le contrat ne liste pas les pièces exigées : une seule est demandée, les autres sont libres.
const DOCUMENT_LABELS = ["Agrément", "Autre pièce justificative"];

const MESSAGES = {
  PENDING: "Votre dossier est en cours de validation par notre équipe.",
  ACTIVE: "Votre auto-école est validée. Reconnectez-vous pour accéder à votre espace.",
  REJECTED: "Votre demande a été rejetée.",
  SUSPENDED: "Votre auto-école est suspendue.",
  DEACTIVATED: "Votre auto-école est désactivée."
} as const;

async function readFiles(organizationId: string) {
  try {
    return await getOrganizationFiles(organizationId);
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "forbidden" || error.kind === "not-found")) return null;
    throw error;
  }
}

/** Étapes 3 et 4 : les pièces, puis le suivi de la demande (maquette 08). */
export async function SchoolApplicationStatusPage({ organizationId, sent }: { organizationId: string; sent: boolean }) {
  const application = (await getMyApplications()).find(item => item.id === organizationId);
  if (!application) notFound();
  const files = await readFiles(application.id);
  const pending = application.status === "PENDING";
  const depositing = pending && !sent;
  const name = application.tradeName ?? application.legalName;

  return (
    <div className={styles.page}>
      <Stepper steps={APPLICATION_STEPS} current={depositing ? 2 : 3} label="Étapes de l’inscription d’une auto-école" horizontal />
      {depositing ? (
        <>
          <h1>Documents de {name}</h1>
          <section className={styles.card} aria-label="Pièces à déposer">
            {DOCUMENT_LABELS.map(label => (
              <UploadOrganizationDocument key={label} organizationId={application.id} label={label} />
            ))}
            {files && files.length > 0 ? (
              <ul className={styles.files} aria-label="Pièces déposées">
                {files.map(file => (
                  <li key={file.id}>
                    {file.label} : {file.fileName}
                  </li>
                ))}
              </ul>
            ) : (
              <p>Aucune pièce déposée pour l’instant.</p>
            )}
            {files && files.length > 0 ? (
              <ButtonLink href={`/inscription-auto-ecole/demande/${application.id}?envoyee=1`} variant="primary">
                Terminer ma demande
              </ButtonLink>
            ) : null}
          </section>
        </>
      ) : (
        <section className={`${styles.card} ${styles.success}`}>
          {pending ? <CheckCircle2 size={64} aria-hidden="true" focusable="false" /> : null}
          <h1>{pending ? "Demande envoyée avec succès !" : name}</h1>
          <p>{MESSAGES[application.status]}</p>
          <p>Statut actuel</p>
          <StatusBadge status={application.status} />
          <ButtonLink href="/" variant="primary">
            Retour au catalogue
          </ButtonLink>
        </section>
      )}
    </div>
  );
}
