import Link from "next/link";
import { getAssignments } from "@/entities/staff/server";
import { AddAssignment, RevokeAssignment } from "@/features/manage-staff";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { formatDate } from "@/shared/lib";
import { EmptyState, Pagination, dashboardStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 20;
const ROLE_LABELS: Record<string, string> = { GERANT: "Gérant", MONITEUR: "Moniteur", SECRETAIRE: "Secrétaire" };

export async function StaffPage({ page }: { page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const result = await getAssignments(active.id, undefined, page, PAGE_SIZE);
  return (
    <div className={styles.page}>
      <h1>Personnel • {active.label}</h1>
      <div className={styles.two}>
        <div className={styles.stack}>
      {result.items.length === 0 ? (
        <EmptyState title="Aucune affectation" description="Personne n’est encore affecté à ce site." />
      ) : (
        <>
          <ul className={`${styles.panel} ${styles.rows}`}>
            {result.items.map(assignment => (
              <li key={assignment.id} aria-label={assignment.user.displayName}>
                <div className={styles.main}>
                  <h2>{assignment.user.displayName}</h2>
                  <p>
                  {ROLE_LABELS[assignment.role] ?? assignment.role}
                  {assignment.licenceCategories?.length ? ` • permis ${assignment.licenceCategories.join(", ")}` : ""} • depuis le {formatDate(assignment.startedAt)}
                  {assignment.revokedAt ? ` • révoqué le ${formatDate(assignment.revokedAt)}` : ""}
                </p>
                </div>
                {assignment.role === "MONITEUR" && !assignment.revokedAt ? (
                  <Link href={`/gerant/moniteurs/${assignment.user.id}`} aria-label={`Disponibilités de ${assignment.user.displayName}`}>
                    Disponibilités
                  </Link>
                ) : null}
                {assignment.role !== "GERANT" && !assignment.revokedAt ? <RevokeAssignment assignmentId={assignment.id} name={assignment.user.displayName} /> : null}
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => `/gerant/personnel?page=${target}`} />
        </>
      )}
        </div>
      <section className={styles.panel} aria-labelledby="affecter">
        <h2 id="affecter">Affecter une personne</h2>
        <AddAssignment siteId={active.id} />
      </section>
      </div>
    </div>
  );
}
