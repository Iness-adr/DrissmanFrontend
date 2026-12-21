import Link from "next/link";
import { EnrollmentBadges } from "@/entities/enrollment";
import { getMyEnrollments } from "@/entities/enrollment/server";
import { formatDate } from "@/shared/lib";
import { EmptyState, Pagination, ButtonLink, dashboardStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 20;

export async function MyEnrollmentsPage({ page }: { page: number }) {
  const result = await getMyEnrollments(page);
  return (
    <div className={styles.page}>
      <h1>Mes inscriptions</h1>
      {result.items.length === 0 ? (
        <EmptyState
          title="Aucune inscription pour le moment"
          description="Choisissez une auto-école et une offre pour commencer."
          action={<ButtonLink href="/sites" variant="secondary">Chercher une auto-école</ButtonLink>}
        />
      ) : (
        <>
          <ul className={`${styles.panel} ${styles.rows}`}>
            {result.items.map(enrollment => (
              <li key={enrollment.id}>
                <div className={styles.main}>
                  <h2>
                    <Link href={`/eleve/inscriptions/${enrollment.id}`}>Permis {enrollment.licenceCategory}</Link>
                  </h2>
                  {/* maquette-only : absent du contrat officiel (offerName) */}
                  {enrollment.offerName ? <p>{enrollment.offerName}</p> : null}
                  <p>Créée le {formatDate(enrollment.createdAt)}</p>
                </div>
                <EnrollmentBadges enrollment={enrollment} />
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => `/eleve/inscriptions?page=${target}`} />
        </>
      )}
    </div>
  );
}
