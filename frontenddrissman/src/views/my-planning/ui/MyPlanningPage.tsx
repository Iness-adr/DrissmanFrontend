import { LessonCard } from "@/entities/lesson";
import { getMyLessons } from "@/entities/lesson/server";
import { EmptyState, Pagination, dashboardStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 10;
const HORIZON_DAYS = 60;

/** Planning en lecture seule : l'élève ne réserve pas (décision 10). Fenêtre, tri et pages viennent du serveur. */
export async function MyPlanningPage({ page }: { page: number }) {
  const lessons = await getMyLessons({ days: HORIZON_DAYS, page, size: PAGE_SIZE });
  return (
    <div className={styles.page}>
      <h1>Mon planning</h1>
      <p>Séances des {HORIZON_DAYS} prochains jours, planifiées par votre auto-école.</p>
      {lessons.items.length === 0 ? (
        <EmptyState title="Aucune séance planifiée" description="Les séances apparaissent ici dès que votre auto-école les planifie." />
      ) : (
        <>
          <ul className={styles.stack}>
            {lessons.items.map(lesson => (
              <li key={lesson.id}>
                <LessonCard lesson={lesson} href={`/eleve/planning/${lesson.id}`} />
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={lessons.totalItems} hrefFor={target => `/eleve/planning?page=${target}`} />
        </>
      )}
    </div>
  );
}
