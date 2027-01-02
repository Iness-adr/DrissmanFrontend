import Link from "next/link";
import type { Lesson } from "@/shared/api";
import { formatDuration, formatSlot } from "@/shared/lib";
import { StatusBadge } from "@/shared/ui";
import { ABSENCE_LABELS } from "../model/labels";
import styles from "./LessonCard.module.css";

/** Séance en lecture seule : créneau à l'heure de Douala, moniteur, véhicule, lieu de rendez-vous, statut. */
export function LessonCard({ lesson, href }: { lesson: Lesson; href?: string }) {
  return (
    <article className={styles.card}>
      <header className={styles.head}>
        <h3>{href ? <Link href={href}>{formatSlot(lesson)}</Link> : formatSlot(lesson)}</h3>
        <StatusBadge status={lesson.status} />
      </header>
      <p>
        Moniteur : {lesson.instructor.displayName} • Véhicule : {lesson.vehicle.registration} • {formatDuration(lesson.durationMinutes)}
      </p>
      {lesson.meetingPoint ? <p>Rendez-vous : {lesson.meetingPoint}</p> : null}
      {lesson.cancellationOrigin === "SCHOOL" ? <p>Annulée par l’auto-école{lesson.cancellationReason ? ` : ${lesson.cancellationReason}` : ""}. Aucune heure n’est retenue.</p> : null}
      {lesson.absenceType ? <p>{ABSENCE_LABELS[lesson.absenceType]}</p> : null}
    </article>
  );
}
