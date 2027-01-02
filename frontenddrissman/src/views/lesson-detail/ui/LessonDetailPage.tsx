import Link from "next/link";
import { getAbsenceOf } from "@/entities/absence/server";
import { canReportAbsence, LessonCard } from "@/entities/lesson";
import { getLessonOr404 } from "@/entities/lesson/server";
import { ReportAbsence } from "@/features/report-absence";
import { pageStyles as styles } from "@/shared/ui";

export async function LessonDetailPage({ lessonId }: { lessonId: string }) {
  const lesson = await getLessonOr404(lessonId);
  const absence = await getAbsenceOf(lesson);
  return (
    <div className={styles.page}>
      <p>
        <Link href="/eleve/planning">Retour au planning</Link>
      </p>
      <h1>Séance</h1>
      <LessonCard lesson={lesson} />
      <ReportAbsence lessonId={lesson.id} canReport={canReportAbsence(lesson)} initial={absence?.report ?? null} canJustify={absence?.canJustify ?? false} />
    </div>
  );
}
