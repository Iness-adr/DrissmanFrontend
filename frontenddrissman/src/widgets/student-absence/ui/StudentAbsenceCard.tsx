import Link from "next/link";
import { AbsenceMinutes } from "@/entities/absence";
import { ABSENCE_LABELS } from "@/entities/lesson";
import { isUpcoming } from "@/entities/planning/server";
import { RestoreMinutes } from "@/features/restore-minutes";
import { DocumentViewer } from "@/features/view-document";
import type { AbsenceReport, Lesson } from "@/shared/api";
import { formatDateTime, formatSlot } from "@/shared/lib";
import { dashboardStyles as styles } from "@/shared/ui";

/** Absence d'un élève vue par le gérant : motif, pièce, heures retenues et rendues. Personne ne valide la pièce (P-11, P-12). */
export function StudentAbsenceCard({ report, lesson }: { report: AbsenceReport; lesson: Lesson }) {
  const about = `${lesson.student.displayName}, ${formatSlot(lesson)}`;
  const retained = (report.deductedMinutes ?? 0) - report.restoredMinutes;
  const reuse = new URLSearchParams({ startsAt: lesson.startsAt, endsAt: lesson.endsAt, instructorId: lesson.instructor.id, vehicleId: lesson.vehicle.id });
  return (
    <article className={`${styles.panel} ${styles.stack}`} aria-label={about}>
      <h3 className={styles.subtitle}>{lesson.student.displayName}</h3>
      <p>
        <Link href={`/gerant/planning/${lesson.id}`}>{formatSlot(lesson)}</Link> • {lesson.instructor.displayName}
      </p>
      <p>
        {ABSENCE_LABELS[report.type]} • enregistrée le {formatDateTime(report.reportedAt)} par {report.reportedBy.displayName}
      </p>
      <p>Motif : {report.reason}</p>
      {report.justificationProvided ? <DocumentViewer source={{ kind: "justification", id: report.id }} title={`Justificatif de ${lesson.student.displayName}`} /> : <p>Aucun justificatif fourni{report.status === "AWAITING_JUSTIFICATION" && report.justificationDeadline ? ` (date limite : ${formatDateTime(report.justificationDeadline)})` : ""}.</p>}
      <AbsenceMinutes report={report} />
      {retained > 0 ? (
        <div>
          <RestoreMinutes absenceReportId={report.id} about={about} />
        </div>
      ) : null}
      {isUpcoming(lesson) ? (
        <p>
          <Link href={`/gerant/planning/nouvelle?${reuse}`} aria-label={`Proposer ce créneau à un autre élève : ${formatSlot(lesson)}`}>
            Proposer ce créneau à un autre élève
          </Link>
        </p>
      ) : null}
    </article>
  );
}
