import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getLessonWithEtag } from "@/entities/planning/server";
import { getActiveInstructors } from "@/entities/staff/server";
import { getVehicles } from "@/entities/vehicle/server";
import { CancelLesson } from "@/features/cancel-lesson";
import { RescheduleLesson } from "@/features/reschedule-lesson";
import { ApiError } from "@/shared/api";
import { formatSlot, isoToDouala } from "@/shared/lib";
import { StatusBadge, dashboardStyles as styles } from "@/shared/ui";

export async function LessonAdminPage({ lessonId }: { lessonId: string }) {
  if (!z.guid().safeParse(lessonId).success) notFound();
  const { data: lesson, etag } = await getLessonWithEtag(lessonId).catch((error: unknown) => {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "forbidden")) notFound();
    throw error;
  });
  const [instructors, vehicles] = await Promise.all([getActiveInstructors(lesson.siteId), getVehicles(lesson.siteId, 0, 100)]);
  const initial = { instructorId: lesson.instructor.id, vehicleId: lesson.vehicle.id, duration: String(lesson.durationMinutes), ...isoToDouala(lesson.startsAt) };
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/planning">Retour au planning</Link>
      </p>
      <h1>Séance de {lesson.student.displayName}</h1>
      <StatusBadge status={lesson.status} />
      <p>
        {formatSlot(lesson)} • {lesson.instructor.displayName} • {lesson.vehicle.registration} • {lesson.meetingPoint}
      </p>
      {lesson.status === "PLANNED" ? (
        <>
          <section className={styles.panel} aria-labelledby="replanifier">
            <h2 id="replanifier">Replanifier</h2>
            <RescheduleLesson key={etag ?? lesson.version} lessonId={lesson.id} etag={etag} resources={{ instructors, vehicles: vehicles.items }} initial={initial} />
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
