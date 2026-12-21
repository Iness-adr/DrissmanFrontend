import Link from "next/link";
import { getSiteEnrollments } from "@/entities/dossier-queue/server";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { formatDate } from "@/shared/lib";
import { getStatusDefinition } from "@/shared/theme";
import { Button, EmptyState, Pagination, Select, StatusBadge, pageStyles as styles } from "@/shared/ui";
import { dossiersHref, ENROLLMENT_STATUSES, FILE_STATUSES, type DossierFilters } from "../model/filters";

const PAGE_SIZE = 20;
const options = (values: readonly string[]) => [{ value: "", label: "Tous" }, ...values.map(value => ({ value, label: getStatusDefinition(value).label }))];

export async function SiteDossiersPage({ filters, page }: { filters: DossierFilters; page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "SECRETAIRE");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const result = await getSiteEnrollments(active.id, filters, page, PAGE_SIZE);

  return (
    <div className={styles.page}>
      <h1>Dossiers d’inscription • {active.label}</h1>
      {/* Formulaire GET : les filtres sont dans l'adresse et appliqués par le serveur. */}
      <form method="get" action="/secretaire/dossiers" className={styles.row} aria-label="Filtrer les dossiers">
        <Select key={filters.fileStatus ?? "all-file"} label="État du dossier" name="fileStatus" defaultValue={filters.fileStatus ?? ""} options={options(FILE_STATUSES)} />
        <Select key={filters.status ?? "all-status"} label="État de l’inscription" name="status" defaultValue={filters.status ?? ""} options={options(ENROLLMENT_STATUSES)} />
        <Button type="submit" variant="secondary">
          Filtrer
        </Button>
      </form>
      {result.items.length === 0 ? (
        <EmptyState title="Aucun dossier" description="Aucun dossier ne correspond à ces filtres." />
      ) : (
        <>
          <div className={styles.scroll} tabIndex={0} role="region" aria-label="Liste des dossiers">
            <table className={styles.table}>
              <caption className="sr-only">Dossiers du site</caption>
              <thead>
                <tr>
                  <th scope="col">Candidat</th>
                  <th scope="col">Permis</th>
                  <th scope="col">Soumis le</th>
                  <th scope="col">Inscription</th>
                  <th scope="col">Dossier</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map(enrollment => (
                  <tr key={enrollment.id}>
                    <th scope="row">{enrollment.student.displayName}</th>
                    <td>{enrollment.licenceCategory}</td>
                    <td>{enrollment.submittedAt ? formatDate(enrollment.submittedAt) : "—"}</td>
                    <td>
                      <StatusBadge status={enrollment.status} />
                    </td>
                    <td>
                      <StatusBadge status={enrollment.fileStatus} />
                    </td>
                    <td>
                      <Link href={`/secretaire/dossiers/${enrollment.id}`} aria-label={`Voir le dossier de ${enrollment.student.displayName}`}>
                        Voir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => dossiersHref(filters, target)} />
        </>
      )}
    </div>
  );
}
