import Link from "next/link";
import { ROLE_LABELS } from "@/entities/staff";
import { getAssignments } from "@/entities/staff/server";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { formatDate } from "@/shared/lib";
import { EmptyState, Pagination, dashboardStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 20;

/** Le gérant consulte l'équipe de son site ; le super-gérant affecte et révoque (décision 1). */
export async function StaffPage({ page }: { page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const result = await getAssignments(active.id, undefined, page, PAGE_SIZE);
  return (
    <div className={styles.page}>
      <h1>Personnel • {active.label}</h1>
      <p>Les affectations sont décidées par le super-gérant.</p>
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
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => `/gerant/personnel?page=${target}`} />
        </>
      )}
    </div>
  );
}
