import Link from "next/link";
import { getOrganizationFiles, getOrganizationOr404 } from "@/entities/organization/server";
import { DecideOrganization } from "@/features/decide-organization";
import { DocumentViewer } from "@/features/view-document";
import { formatDate } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState, StatusBadge } from "@/shared/ui";

export async function AdminOrganizationPage({ organizationId }: { organizationId: string }) {
  const organization = await getOrganizationOr404(organizationId);
  const documents = await getOrganizationFiles(organization.id);
  const name = organization.tradeName ?? organization.legalName;

  return (
    <div className={styles.page}>
      <p>
        <Link href={`/admin/auto-ecoles?etat=${organization.status}`}>Retour aux auto-écoles</Link>
      </p>
      <h1>{name}</h1>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="demande">
          <h2 id="demande">La demande</h2>
          <StatusBadge status={organization.status} />
          <p>Raison sociale : {organization.legalName}</p>
          <p>Agrément : {organization.approvalNumber}</p>
          <p>
            Adresse : {organization.address.line}, {organization.address.city}
          </p>
          <p>
            Contact : {organization.phone} • {organization.email}
          </p>
          <p>Déposée le {formatDate(organization.createdAt)}</p>
        </section>
        <section className={styles.panel} aria-labelledby="pieces">
          <h2 id="pieces">Pièces d’agrément</h2>
          {documents.length === 0 ? <EmptyState title="Aucune pièce" description="Aucune pièce n’a été déposée." /> : null}
          <ul className={styles.rows}>
            {documents.map(document => (
              <li key={document.id}>
                <span>
                  <strong>{document.label}</strong>
                  <br />
                  {document.fileName}
                </span>
                <DocumentViewer source={{ kind: "organization-document", id: document.id }} title={document.label} />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className={styles.panel} aria-labelledby="decision">
        <h2 id="decision">Décision</h2>
        <DecideOrganization organizationId={organization.id} name={name} status={organization.status} />
      </section>
    </div>
  );
}
