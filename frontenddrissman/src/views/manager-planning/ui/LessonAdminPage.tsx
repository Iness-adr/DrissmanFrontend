import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getAbsenceOf } from "@/entities/absence/server";
import { getLessonWithEtag } from "@/entities/planning/server";
import { getActiveInstructors } from "@/entities/staff/server";
import { getVehicles } from "@/entities/vehicle/server";
import { CancelLesson } from "@/features/cancel-lesson";
import { RescheduleLesson } from "@/features/reschedule-lesson";
import { ApiError } from "@/shared/api";
import { formatSlot, isoToDouala } from "@/shared/lib";
import { StatusBadge, dashboardStyles as styles } from "@/shared/ui";
import { StudentAbsenceCard } from "@/widgets/student-absence";

export async function LessonAdminPage({ lessonId }: { lessonId: string }) {
  if (!z.guid().safeParse(lessonId).success) notFound();
  const { data: lesson, etag } = await getLessonWithEtag(lessonId).catch((error: unknown) => {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "forbidden")) notFound();
    throw error;
  });
  const [absence, instructors, vehicles] = await Promise.all([getAbsenceOf(lesson), getActiveInstructors(lesson.siteId), getVehicles(lesson.siteId, 0, 100)]);
  const initial = { instructorId: lesson.instructor.id, vehicleId: lesson.vehicle.id, duration: String(lesson.durationMinutes), ...isoToDouala(lesson.startsAt) };
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/planning">Retour au planning</Link>
      </p>
      <h1>Séance de {lesson.student.displayName}</h1>
      <StatusBadge status={lesson.status} />
      <p>
        {[formatSlot(lesson), lesson.instructor.displayName, lesson.vehicle.registration, lesson.meetingPoint].filter(Boolean).join(" • ")}
      </p>
      {lesson.cancellationOrigin ? (
        <p>
          Annulation à l’initiative de {lesson.cancellationOrigin === "SCHOOL" ? "l’auto-école : aucune heure n’est retenue" : "l’élève"}
          {lesson.cancellationReason ? ` • Motif : ${lesson.cancellationReason}` : ""}
        </p>
      ) : null}
      {absence ? (
        <section aria-labelledby="absence">
          <h2 id="absence">Absence</h2>
          <StudentAbsenceCard report={absence.report} lesson={lesson} />
        </section>
      ) : null}
      {lesson.status === "PLANNED" ? (
        <>
          <section className={styles.panel} aria-labelledby="replanifier">
            <h2 id="replanifier">Replanifier</h2>
            <RescheduleLesson lessonId={lesson.id} siteId={lesson.siteId} enrollmentId={lesson.enrollmentId} etag={etag} resources={{ instructors, vehicles: vehicles.items }} initial={initial} />
          </section>
          <section className={styles.panel} aria-labelledby="annuler">
            <h2 id="annuler">Annuler</h2>
            <CancelLesson lessonId={lesson.id} etag={etag} />
          </section>
        </>
      ) : (
        <p>Cette séance ne peut plus être modifiée.</p>
      )}
    </div>
  );
}
