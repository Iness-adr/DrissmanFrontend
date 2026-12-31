import { QuotaGauge } from "@/entities/quota";
import { getEnrollmentQuotas } from "@/entities/quota/server";
import { getMyStudents } from "@/entities/staff/server";
import { ApiError } from "@/shared/api";
import { formatDateTime } from "@/shared/lib";
import { Alert, dashboardStyles as styles, EmptyState, Pagination } from "@/shared/ui";

const PAGE_SIZE = 20;

async function readQuotas(enrollmentId: string) {
  try {
    return await getEnrollmentQuotas(enrollmentId);
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** Un élève n'a pas de moniteur permanent : la liste vient des séances du moniteur, passées et à venir (décision 4). */
export async function InstructorStudentsPage({ page }: { page: number }) {
  const result = await getMyStudents(page, PAGE_SIZE);
  const quotas = await Promise.all(result.items.map(item => readQuotas(item.enrollmentId)));

  return (
    <div className={styles.page}>
      <h1>Mes élèves</h1>
      <p>Élèves ayant au moins une séance avec vous, passée ou à venir, et leurs heures restantes.</p>
      {result.items.length === 0 ? <EmptyState title="Aucun élève" description="Aucune séance ne vous a encore été confiée." /> : null}
      <div className={styles.two}>
        {result.items.map((item, index) => {
          const balance = quotas[index];
          return (
            <section key={item.enrollmentId} className={styles.panel} aria-label={item.student.displayName}>
              <h2>{item.student.displayName}</h2>
              <p>
                Permis {item.licenceCategory}
                <br />
                Dernière séance avec vous : {item.lastLessonAt ? formatDateTime(item.lastLessonAt) : "aucune"}
                <br />
                Prochaine séance avec vous : {item.nextLessonAt ? formatDateTime(item.nextLessonAt) : "aucune"}
              </p>
              {balance ? (
                <>
                  <QuotaGauge label="Code" balance={balance.theory} />
                  <QuotaGauge label="Conduite" balance={balance.practice} />
                </>
              ) : (
                <Alert variant="error">Les minutes de cet élève n’ont pas pu être chargées.</Alert>
              )}
            </section>
          );
        })}
      </div>
      {result.totalItems > PAGE_SIZE ? <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => `/moniteur/quotas?page=${target}`} /> : null}
    </div>
  );
}
