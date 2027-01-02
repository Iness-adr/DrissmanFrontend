import Link from "next/link";
import { SkillRadar } from "@/entities/evaluation";
import { getLessonEvaluation } from "@/entities/evaluation/server";
import { ABSENCE_LABELS } from "@/entities/lesson";
import { getLessonOr404 } from "@/entities/lesson/server";
import { EvaluateLesson } from "@/features/evaluate-lesson";
import { RunLesson } from "@/features/run-lesson";
import { formatDateTime, formatDuration, formatSlot } from "@/shared/lib";
import { dashboardStyles as styles, StatusBadge } from "@/shared/ui";

/** Une séance : la conduire et la noter pendant son déroulement. */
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
          {lesson.meetingPoint ? <p>Rendez-vous : {lesson.meetingPoint}</p> : null}
          {/* Le moniteur sait qu'un justificatif existe, pas ce qu'il contient (P-13). */}
          {lesson.absenceType ? (
            <p>
              {ABSENCE_LABELS[lesson.absenceType]}
              {lesson.absenceReportedAt ? ` • enregistrée le ${formatDateTime(lesson.absenceReportedAt)}` : ""} • {lesson.justificationProvided ? "Justificatif fourni" : "Aucun justificatif fourni"}
            </p>
          ) : null}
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
                Total : {evaluation.total.toLocaleString("fr-FR")} / 20 • {evaluation.thresholdsMet ? "Seuil de 12/20 atteint" : "Seuil de 12/20 non atteint"}
              </p>
              <SkillRadar evaluation={evaluation} />
              {evaluation.observations ? <p>{evaluation.observations}</p> : null}
            </>
          ) : started ? (
            <EvaluateLesson lessonId={lesson.id} />
          ) : (
            <p>{lesson.status === "PLANNED" ? "Les notes se saisissent pendant la séance, une fois démarrée." : "Cette séance n’a pas eu lieu : aucune note."}</p>
          )}
        </section>
      </div>
    </div>
  );
}
