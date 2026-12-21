import Link from "next/link";
import { SkillRadar } from "@/entities/evaluation";
import { getLessonEvaluation } from "@/entities/evaluation/server";
import { getLessonOr404 } from "@/entities/lesson/server";
import { EvaluateLesson } from "@/features/evaluate-lesson";
import { RunLesson } from "@/features/run-lesson";
import { formatDuration, formatSlot } from "@/shared/lib";
import { dashboardStyles as styles, StatusBadge } from "@/shared/ui";

/** Une séance : la conduire, puis la noter. */
export async function InstructorLessonPage({ lessonId }: { lessonId: string }) {
  const lesson = await getLessonOr404(lessonId);
  const started = lesson.status === "IN_PROGRESS" || lesson.status === "COMPLETED";
  const evaluation = started ? await getLessonEvaluation(lesson.enrollmentId, lesson.id) : null;
  const about = lesson.student.displayName;

  return (
    <div className={styles.page}>
      <p>
        <Link href="/moniteur/planning">Retour au planning</Link>
      </p>
      <h1>Séance avec {about}</h1>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="detail">
          <h2 id="detail">{formatSlot(lesson)}</h2>
          <StatusBadge status={lesson.status} />
          <p>
            Véhicule : {lesson.vehicle.registration} • {formatDuration(lesson.durationMinutes)}
          </p>
          <p>Rendez-vous : {lesson.meetingPoint}</p>
          {lesson.status === "PLANNED" ? (
            <>
              <RunLesson lessonId={lesson.id} action="start" about={about} />
              <RunLesson lessonId={lesson.id} action="no-show" about={about} />
            </>
          ) : null}
          {lesson.status === "IN_PROGRESS" ? <RunLesson lessonId={lesson.id} action="complete" about={about} /> : null}
        </section>

        <section className={styles.panel} aria-labelledby="notes">
          <h2 id="notes">Saisie des notes</h2>
          {evaluation ? (
            <>
              <p>
                Total : {evaluation.total.toLocaleString("fr-FR")} / 20 • {evaluation.thresholdsMet ? "Seuils atteints" : "Seuils non atteints"}
              </p>
              <SkillRadar evaluation={evaluation} />
              {evaluation.observations ? <p>{evaluation.observations}</p> : null}
            </>
          ) : started ? (
            <EvaluateLesson lessonId={lesson.id} />
          ) : (
            <p>Les notes se saisissent une fois la séance démarrée.</p>
          )}
        </section>
      </div>
    </div>
  );
}
