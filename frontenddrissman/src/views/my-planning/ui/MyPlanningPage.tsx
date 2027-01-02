import Link from "next/link";
import { LessonCard } from "@/entities/lesson";
import { getMyLessons, getMyPastLessons } from "@/entities/lesson/server";
import { EmptyState, Pagination, dashboardStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 10;
const HORIZON_DAYS = 60;

/** Planning en lecture seule : l'élève ne réserve pas (décision 10). Fenêtre, tri et pages viennent du serveur. */
export async function MyPlanningPage({ page, past }: { page: number; past: boolean }) {
  const lessons = past ? await getMyPastLessons(page, PAGE_SIZE) : await getMyLessons({ days: HORIZON_DAYS, page, size: PAGE_SIZE });
  const base = past ? "/eleve/planning?vue=passees" : "/eleve/planning";
  return (
    <div className={styles.page}>
      <h1>Mon planning</h1>
      <nav aria-label="Vue du planning">
        <ul className={styles.tabs}>
          <li>
            <Link href="/eleve/planning" aria-current={past ? undefined : "page"}>
              À venir
            </Link>
          </li>
          <li>
            <Link href="/eleve/planning?vue=passees" aria-current={past ? "page" : undefined}>
              Passées
            </Link>
          </li>
        </ul>
      </nav>
      <p>{past ? "Séances des douze derniers mois, la plus récente d’abord." : `Séances des ${HORIZON_DAYS} prochains jours, planifiées par votre auto-école.`}</p>
      {lessons.items.length === 0 ? (
        past ? <EmptyState title="Aucune séance passée" description="Vos séances apparaissent ici une fois leur date passée." /> : <EmptyState title="Aucune séance planifiée" description="Les séances apparaissent ici dès que votre auto-école les planifie." />
      ) : (
        <>
          <ul className={styles.stack}>
            {lessons.items.map(lesson => (
              <li key={lesson.id}>
                <LessonCard lesson={lesson} href={`/eleve/planning/${lesson.id}`} />
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={lessons.totalItems} hrefFor={target => `${base}${past ? "&" : "?"}page=${target}`} />
        </>
      )}
    </div>
  );
}
