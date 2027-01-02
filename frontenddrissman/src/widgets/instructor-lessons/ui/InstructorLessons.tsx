import Link from "next/link";
import { RunLesson } from "@/features/run-lesson";
import type { Lesson } from "@/shared/api";
import { formatTime } from "@/shared/lib";
import { StatusBadge } from "@/shared/ui";
import styles from "./InstructorLessons.module.css";

/** Séances d'un jour (maquette 03) : heure, élève, lieu, et l'action suivante. */
export function InstructorLessons({ lessons }: { lessons: Lesson[] }) {
  // Un seul bouton orange par zone : la séance à conduire maintenant.
  const next = lessons.find(lesson => lesson.status === "IN_PROGRESS") ?? lessons.find(lesson => lesson.status === "PLANNED");
  return (
    <ul className={styles.list}>
      {lessons.map(lesson => {
        const about = `${lesson.student.displayName} à ${formatTime(lesson.startsAt)}`;
        return (
          <li key={lesson.id}>
            <span className={styles.time}>
              {formatTime(lesson.startsAt)} – {formatTime(lesson.endsAt)}
            </span>
            <span className={styles.who}>
              <Link href={`/moniteur/planning/${lesson.id}`}>{lesson.student.displayName}</Link>
              {lesson.meetingPoint ? <span>{lesson.meetingPoint}</span> : null}
            </span>
            <StatusBadge status={lesson.status} />
            {lesson.status === "PLANNED" ? <RunLesson lessonId={lesson.id} action="start" about={about} secondary={lesson !== next} /> : null}
            {lesson.status === "IN_PROGRESS" ? <RunLesson lessonId={lesson.id} action="complete" about={about} secondary={lesson !== next} /> : null}
          </li>
        );
      })}
    </ul>
  );
}
