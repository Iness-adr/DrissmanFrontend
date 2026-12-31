import Link from "next/link";
import { getSiteEnrollments } from "@/entities/dossier-queue/server";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { EmptyState, Pagination, StatusBadge, dashboardStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 20;
const VIEWS = [
  { key: "a-valider", label: "À valider", filters: { status: "SUBMITTED", fileStatus: "COMPLETE" } },
  { key: "actives", label: "Actives", filters: { status: "ACTIVE" } },
  { key: "refusees", label: "Refusées", filters: { status: "REFUSED" } },
  { key: "toutes", label: "Toutes", filters: {} }
] as const;

export async function ManagerEnrollmentsPage({ view, page }: { view: string | undefined; page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const current = VIEWS.find(item => item.key === view) ?? VIEWS[0];
  const result = await getSiteEnrollments(active.id, current.filters, page, PAGE_SIZE);
  return (
    <div className={styles.page}>
      <h1>Inscriptions • {active.label}</h1>
      <nav aria-label="Vue des inscriptions">
        <ul className={styles.tabs}>
          {VIEWS.map(item => (
            <li key={item.key}>
              <Link href={`/gerant/inscriptions?vue=${item.key}`} aria-current={item.key === current.key ? "page" : undefined}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {result.items.length === 0 ? (
        <EmptyState title="Aucune inscription" description="Rien à afficher dans cette vue." />
      ) : (
        <>
          <ul className={`${styles.panel} ${styles.rows}`}>
            {result.items.map(enrollment => (
              <li key={enrollment.id}>
                <div className={styles.main}>
                  <h2>
                    <Link href={`/gerant/inscriptions/${enrollment.id}`}>{enrollment.student.displayName}</Link>
                  </h2>
                  <p>{enrollment.offerName ?? `Permis ${enrollment.licenceCategory}`}</p>
                </div>
                <StatusBadge status={enrollment.status} />
                <StatusBadge status={enrollment.fileStatus} />
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => `/gerant/inscriptions?vue=${current.key}&page=${target}`} />
        </>
      )}
    </div>
  );
}
