import { getLessonsBetween } from "@/entities/lesson/server";
import { QuotaGauge } from "@/entities/quota";
import { getEnrollmentQuotas } from "@/entities/quota/server";
import { ApiError } from "@/shared/api";
import { todayRange } from "@/shared/lib";
import { Alert, dashboardStyles as styles, EmptyState } from "@/shared/ui";

async function readQuotas(enrollmentId: string) {
  try {
    return await getEnrollmentQuotas(enrollmentId);
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** Élèves des séances des 31 prochains jours : le contrat n'a pas de liste « mes élèves ». */
export async function InstructorStudentsPage() {
  const range = todayRange(31);
  const lessons = await getLessonsBetween(range.from, range.to, 0, 100);
  const students = [...new Map(lessons.items.map(lesson => [lesson.enrollmentId, lesson.student])).entries()];
  const quotas = await Promise.all(students.map(([enrollmentId]) => readQuotas(enrollmentId)));

  return (
    <div className={styles.page}>
      <h1>Quotas des élèves</h1>
      <p>Élèves ayant une séance avec vous dans les 31 prochains jours.</p>
      {students.length === 0 ? <EmptyState title="Aucun élève" description="Aucune séance planifiée sur la période." /> : null}
      <div className={styles.two}>
        {students.map(([enrollmentId, student], index) => {
          const balance = quotas[index];
          return (
            <section key={enrollmentId} className={styles.panel} aria-label={student.displayName}>
              <h2>{student.displayName}</h2>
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
    </div>
  );
}
